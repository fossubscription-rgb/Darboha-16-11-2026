import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer as createHttpServer, request as httpRequest } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn as spawnTunnel } from "node:child_process";
import { addressAllowed, deniedPage, isLoopback, normalizeAddress, readLanPolicy } from "./lan-access.mjs";
import { cloudflaredPath, readRemoteConfig, readRemoteToken, tunnelClientIp, writeRemoteStatus } from "./remote-access.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicPort = Number(process.env.SCHOOLNOTIFY_PORT || 43123);
const internalPort = Number(process.env.SCHOOLNOTIFY_INTERNAL_PORT || 43124);
const lan = process.env.SCHOOLNOTIFY_LAN === "1";
function defaultDataDir() {
  if (process.env.SCHOOLNOTIFY_DATA_DIR) return path.resolve(process.env.SCHOOLNOTIFY_DATA_DIR);
  if (process.platform === "win32" || /onedrive/i.test(root)) {
    const base = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || process.env.HOME || root, "AppData", "Local");
    return path.join(base, "FOS-SchoolNotify");
  }
  return path.join(root, ".schoolnotify-data");
}
const dataDir = defaultDataDir();
const logDir = path.join(dataDir, "logs");

mkdirSync(logDir, { recursive: true });
mkdirSync(path.join(dataDir, "backups"), { recursive: true });
mkdirSync(path.join(dataDir, "pglite"), { recursive: true });

function log(line) {
  const text = `${new Date().toISOString()} ${line}\n`;
  appendFileSync(path.join(logDir, "schoolnotify.log"), text);
  process.stdout.write(text);
}

function logChunk(chunk) {
  appendFileSync(path.join(logDir, "schoolnotify.log"), chunk);
  process.stdout.write(chunk);
}

function recentLog() {
  const file = path.join(logDir, "schoolnotify.log");
  if (!existsSync(file)) return "";
  return readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).slice(-30).join("\n");
}

function loadSecrets() {
  const file = path.join(root, "local-secrets.env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

function lanSecret() {
  const file = path.join(dataDir, "lan-access.txt");
  if (!existsSync(file)) {
    const code = randomBytes(9).toString("base64url");
    writeFileSync(file, `${code}\n`, { mode: 0o600 });
  }
  return readFileSync(file, "utf8").trim();
}

function cookieValue(code) {
  return createHash("sha256").update(`schoolnotify-lan:${code}`).digest("hex");
}

function cookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const index = part.indexOf("=");
    if (index < 1) continue;
    out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

function same(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function loginPage(error = "") {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SchoolNotify local access</title>
  <style>body{font:16px Segoe UI,Arial,sans-serif;background:#f1f5f9;color:#24354a}main{max-width:420px;margin:12vh auto;background:#fff;padding:24px;border-radius:12px}input,button{font:inherit;padding:10px;width:100%;margin-top:8px}button{background:#244c79;color:#fff;border:0;border-radius:7px}</style>
  </head><body><main><h1>Finland Oman School</h1><p>This SchoolNotify computer is shared on the school network. Enter the local access code shown on the server.</p>
  ${error ? `<p style="color:#a74747">${error}</p>` : ""}
  <form method="post" action="/__lan-login"><label>Access code<input name="code" autocomplete="current-password"></label><button type="submit">Open SchoolNotify</button></form>
  </main></body></html>`;
}

loadSecrets();
delete process.env.DATABASE_URL;
delete process.env.DATABASE_URL_UNPOOLED;
delete process.env.CURSOR_APP_ID;
process.env.SCHOOLNOTIFY_LOCAL = "1";
process.env.SCHOOLNOTIFY_DATA_DIR = dataDir;
process.env.PUPPETEER_SKIP_DOWNLOAD = process.env.PUPPETEER_SKIP_DOWNLOAD || "true";

let child = null;
let stopping = false;
let restarts = 0;
let ready = false;

function failStartup(code) {
  stopping = true;
  log(`SchoolNotify could not start. Exit code ${code ?? "unknown"}.`);
  const detail = recentLog();
  if (detail) {
    process.stdout.write("\nStartup error:\n" + detail + "\n");
  }
  gateway.close();
  tunnelGateway.close();
  try { unlinkSync(pidFile); } catch {}
  process.exit(code || 1);
}

function startNext() {
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const built = existsSync(path.join(root, ".next", "BUILD_ID"));
  const args = built
    ? [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(internalPort)]
    : [nextBin, "dev", "--hostname", "127.0.0.1", "--port", String(internalPort)];
  log(built ? `starting built SchoolNotify on 127.0.0.1:${internalPort}` : `starting SchoolNotify development server on 127.0.0.1:${internalPort}`);
  const startedAt = Date.now();
  child = spawn(process.execPath, args, {
    cwd: root,
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  child.stdout.on("data", logChunk);
  child.stderr.on("data", logChunk);
  child.on("exit", (code) => {
    child = null;
    if (stopping) return;
    const failedDuringStartup = !ready || Date.now() - startedAt < 20000;
    if (failedDuringStartup) {
      failStartup(code || 1);
      return;
    }
    restarts += 1;
    if (restarts > 3) {
      failStartup(code || 1);
      return;
    }
    log(`SchoolNotify process stopped with code ${code}. Restarting (${restarts} of 3).`);
    setTimeout(startNext, Math.min(10000, 1000 * restarts));
  });
}

function proxy(req, res, remote, https, remoteVisitor = false) {
  const headers = {
    ...req.headers,
    host: `127.0.0.1:${internalPort}`,
    "x-schoolnotify-client": normalizeAddress(remote),
    "x-schoolnotify-remote": remoteVisitor ? "1" : "0",
    "x-forwarded-for": normalizeAddress(remote),
    "x-forwarded-proto": https ? "https" : "http",
  };
  const upstream = httpRequest(
    { hostname: "127.0.0.1", port: internalPort, path: req.url, method: req.method, headers },
    (incoming) => {
      res.writeHead(incoming.statusCode || 502, incoming.headers);
      incoming.pipe(res);
    },
  );
  upstream.on("error", () => {
    res.writeHead(503, { "content-type": "text/plain; charset=utf-8" });
    res.end("SchoolNotify is starting. Refresh this page in a few seconds.");
  });
  req.pipe(upstream);
}

const startupPolicy = readLanPolicy(dataDir);
const useHttps = lan && startupPolicy.https;
if (lan && !existsSync(path.join(dataDir, "lan-policy.json"))) {
  writeFileSync(path.join(dataDir, "lan-policy.json"), JSON.stringify({ requireAccessCode: false, allowedIps: [], https: true }, null, 2));
}
if (useHttps) {
  const cert = spawnSync(process.execPath, [path.join(root, "scripts", "ensure-lan-cert.mjs")], {
    cwd: root,
    env: { ...process.env, SCHOOLNOTIFY_DATA_DIR: dataDir },
    encoding: "utf8",
  });
  if (cert.status !== 0 || !existsSync(path.join(dataDir, "lan-key.pem")) || !existsSync(path.join(dataDir, "lan-cert.pem"))) {
    process.stderr.write(cert.stderr || cert.stdout || "Could not create the school network HTTPS certificate.\n");
    process.exit(1);
  }
}

function handleRequest(req, res) {
  const remote = req.socket.remoteAddress || "";
  const localCaller = isLoopback(remote);
  const policy = readLanPolicy(dataDir);
  if (lan && !localCaller) {
    if (!addressAllowed(remote, policy.allowedIps)) {
      res.writeHead(403, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      res.end(deniedPage("This computer is not on the authorized school network, or it is not on the approved computer list."));
      return;
    }
    if (policy.requireAccessCode) {
      const accessCode = lanSecret();
      if (req.method === "POST" && req.url === "/__lan-login") {
        let body = "";
        req.on("data", (chunk) => {
          body += chunk;
          if (body.length > 4000) req.destroy();
        });
        req.on("end", () => {
          const code = new URLSearchParams(body).get("code") || "";
          if (!same(code, accessCode)) {
            res.writeHead(401, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
            res.end(loginPage("The access code is not correct."));
            return;
          }
          const secure = useHttps ? "; Secure" : "";
          res.writeHead(302, {
            location: "/",
            "set-cookie": `schoolnotify_lan=${cookieValue(accessCode)}; HttpOnly; SameSite=Strict; Path=/${secure}`,
            "cache-control": "no-store",
          });
          res.end();
        });
        return;
      }
      const presented = cookies(req.headers.cookie).schoolnotify_lan || "";
      if (!same(presented, cookieValue(accessCode))) {
        res.writeHead(401, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        res.end(loginPage());
        return;
      }
    }
  }
  proxy(req, res, remote, useHttps);
}

function handleTunnelRequest(req, res) {
  const peer = req.socket.remoteAddress || "";
  if (!isLoopback(peer)) {
    res.writeHead(403, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(deniedPage("Remote access accepts connections only from the Cloudflare tunnel on this computer."));
    return;
  }
  const visitor = tunnelClientIp(req);
  if (!visitor) {
    proxy(req, res, peer, true);
    return;
  }
  const config = readRemoteConfig(dataDir);
  if (!config.enabled) {
    res.writeHead(403, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(deniedPage("Remote access is turned off."));
    return;
  }
  if (config.allowedIps.length && !addressAllowed(visitor, config.allowedIps)) {
    res.writeHead(403, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(deniedPage("This computer is not on the approved remote access list."));
    return;
  }
  proxy(req, res, visitor, true, true);
}

const tunnelPort = Number(process.env.SCHOOLNOTIFY_TUNNEL_PORT || 43125);
const tunnelGateway = createHttpServer(handleTunnelRequest);

const gateway = useHttps
  ? createHttpsServer({ key: readFileSync(path.join(dataDir, "lan-key.pem")), cert: readFileSync(path.join(dataDir, "lan-cert.pem")) }, handleRequest)
  : createHttpServer(handleRequest);

const pidFile = path.join(dataDir, "schoolnotify.pid");
writeFileSync(pidFile, String(process.pid));

function probeReady() {
  const started = Date.now();
  const timer = setInterval(() => {
    const probe = httpRequest({ hostname: "127.0.0.1", port: internalPort, path: "/", method: "GET" }, (incoming) => {
      incoming.resume();
      if (!ready && incoming.statusCode && incoming.statusCode < 500) {
        ready = true;
        clearInterval(timer);
        log("SchoolNotify backend responded successfully.");
      }
    });
    probe.on("error", () => {});
    probe.end();
    if (!ready && Date.now() - started > 90000) {
      clearInterval(timer);
      if (!ready && !stopping) failStartup(1);
    }
  }, 1000);
}

gateway.listen(publicPort, lan ? "0.0.0.0" : "127.0.0.1", () => {
  const scheme = useHttps ? "https" : "http";
  log(`SchoolNotify is starting at ${scheme}://127.0.0.1:${publicPort}`);
  if (lan) {
    const policy = readLanPolicy(dataDir);
    log("School network access is on. Authorized school computers can open the dashboard directly.");
    if (policy.requireAccessCode) log(`LAN access code authentication is on. The code is in ${path.join(dataDir, "lan-access.txt")}`);
    else log("LAN access code authentication is off.");
    if (policy.allowedIps.length) log(`Approved computers: ${policy.allowedIps.join(", ")}`);
    else log("Access is limited to private school-network addresses. School IT can restrict this further in Settings.");
    if (useHttps) log(`HTTPS certificate for school IT: ${path.join(dataDir, "lan-cert.cer")}`);
  } else {
    log("Listening on this computer only. Other computers cannot open the portal.");
  }
  log("Installation and this launcher do not send WhatsApp messages.");
  if (/onedrive/i.test(root)) log("SchoolNotify is running from a OneDrive folder. WhatsApp sessions and the browser profile stay in the local application data folder.");
  probeReady();
});

startNext();

let tunnelChild = null;
let tunnelStopping = false;
let tunnelRestarts = 0;
let tunnelWanted = false;

function stopTunnel() {
  tunnelStopping = true;
  tunnelWanted = false;
  if (tunnelChild) tunnelChild.kill();
  tunnelChild = null;
  try { unlinkSync(path.join(dataDir, "cloudflared.pid")); } catch {}
}

function startTunnel(reason) {
  const config = readRemoteConfig(dataDir);
  const token = readRemoteToken(dataDir);
  if (!config.enabled || !token) {
    writeRemoteStatus(dataDir, config.enabled ? "Error" : "Disabled", config.enabled ? "Cloudflare tunnel token is missing." : "");
    return;
  }
  if (tunnelChild) return;
  tunnelStopping = false;
  writeRemoteStatus(dataDir, reason === "reconnect" ? "Reconnecting" : "Starting", "Starting the Cloudflare tunnel.");
  const binary = cloudflaredPath(root);
  tunnelChild = spawnTunnel(binary, ["tunnel", "--no-autoupdate", "--protocol", "http2", "run", "--token", token], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  writeFileSync(path.join(dataDir, "cloudflared.pid"), String(tunnelChild.pid || ""));
  const onLog = (chunk) => {
    const text = String(chunk);
    appendFileSync(path.join(logDir, "cloudflared.log"), text.replaceAll(token, "[token]"));
    if (/Registered tunnel connection|Connection registered/i.test(text)) {
      tunnelRestarts = 0;
      writeRemoteStatus(dataDir, "Connected", "Remote access is connected.");
    }
  };
  tunnelChild.stdout.on("data", onLog);
  tunnelChild.stderr.on("data", onLog);
  tunnelChild.on("error", (error) => {
    tunnelChild = null;
    writeRemoteStatus(dataDir, "Error", error.message || "Could not start cloudflared.");
  });
  tunnelChild.on("exit", (code) => {
    tunnelChild = null;
    if (tunnelStopping || stopping) return;
    const latest = readRemoteConfig(dataDir);
    if (!latest.enabled || !latest.autoReconnect) {
      tunnelWanted = false;
      writeRemoteStatus(dataDir, "Disconnected", `Cloudflare tunnel stopped with code ${code ?? "unknown"}.`);
      return;
    }
    tunnelWanted = true;
    tunnelRestarts += 1;
    writeRemoteStatus(dataDir, "Reconnecting", "Cloudflare tunnel stopped. Reconnecting.");
    setTimeout(() => startTunnel("reconnect"), Math.min(15000, 1000 * tunnelRestarts));
  });
}

function syncTunnel() {
  const config = readRemoteConfig(dataDir);
  const connectFile = path.join(dataDir, "remote-access-connect");
  if (existsSync(connectFile)) {
    try { unlinkSync(connectFile); } catch {}
    if (config.enabled) tunnelWanted = true;
  }
  if (!config.enabled) {
    if (tunnelChild || tunnelWanted) stopTunnel();
    writeRemoteStatus(dataDir, "Disabled", "");
    return;
  }
  if (!tunnelWanted) {
    if (!tunnelChild) writeRemoteStatus(dataDir, "Disconnected", config.autoStart ? "" : "Remote access is enabled. Automatic startup is off.");
    return;
  }
  if (!tunnelChild) startTunnel(tunnelRestarts > 0 ? "reconnect" : "start");
}

tunnelGateway.listen(tunnelPort, "127.0.0.1", () => {
  log(`Remote access origin is listening on 127.0.0.1:${tunnelPort}. Point the Cloudflare public hostname to http://127.0.0.1:${tunnelPort}`);
  const config = readRemoteConfig(dataDir);
  tunnelWanted = config.enabled && config.autoStart;
  syncTunnel();
  setInterval(syncTunnel, 3000);
});

function shutdown() {
  stopping = true;
  stopTunnel();
  gateway.close();
  tunnelGateway.close();
  if (child) child.kill();
  try { unlinkSync(pidFile); } catch {}
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
