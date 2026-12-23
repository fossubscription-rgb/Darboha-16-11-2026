import { spawn } from "node:child_process";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.SCHOOLNOTIFY_PORT || 43123);
const dataDir = path.resolve(process.env.SCHOOLNOTIFY_DATA_DIR || path.join(process.env.LOCALAPPDATA || root, "FOS-SchoolNotify"));
const logFile = path.join(dataDir, "logs", "schoolnotify.log");

function tailLog() {
  if (!existsSync(logFile)) return "No startup log was written.";
  return readFileSync(logFile, "utf8").split(/\r?\n/).filter(Boolean).slice(-40).join("\n");
}

async function responds() {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/`, { redirect: "manual" });
    return response.status >= 200 && response.status < 500 && response.status !== 503;
  } catch {
    return false;
  }
}

function stopStarted(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

mkdirSync(path.dirname(logFile), { recursive: true });

if (await responds()) {
  console.log("SchoolNotify backend is already responding.");
  process.exit(0);
}

const child = spawn(process.execPath, [path.join(root, "scripts", "start-local.mjs")], {
  cwd: root,
  env: {
    ...process.env,
    SCHOOLNOTIFY_LOCAL: "1",
    SCHOOLNOTIFY_DATA_DIR: dataDir,
    SCHOOLNOTIFY_HOLD_SENDS: "1",
    SCHOOLNOTIFY_HEALTHCHECK: "1",
    DATABASE_URL: "",
    CURSOR_APP_ID: "",
    PUPPETEER_SKIP_DOWNLOAD: "true",
  },
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
});

let output = "";
child.stdout.on("data", (chunk) => {
  output += chunk;
  process.stdout.write(chunk);
});
child.stderr.on("data", (chunk) => {
  output += chunk;
  process.stderr.write(chunk);
});

const started = Date.now();
let ready = false;
while (Date.now() - started < 90000) {
  if (child.exitCode !== null) break;
  if (await responds()) {
    ready = true;
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

if (!ready) {
  stopStarted(child);
  console.error("SchoolNotify did not become ready. The backend did not respond.");
  console.error(output.trim() || tailLog());
  process.exit(1);
}

stopStarted(child);
await new Promise((resolve) => setTimeout(resolve, 800));
console.log("SchoolNotify backend responded successfully.");
