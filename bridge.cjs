const { Client, LocalAuth } = require("whatsapp-web.js");
const QR = require("qrcode");
const readline = require("readline");
const fs = require("fs");
const path = require("path");

function browserPath() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    ...["ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"]
      .filter((key) => process.env[key])
      .flatMap((key) => ["Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"].map((item) => path.join(process.env[key], item))),
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((item) => item && fs.existsSync(item));
}

function dataRoot() {
  if (process.env.SCHOOLNOTIFY_DATA_DIR) return process.env.SCHOOLNOTIFY_DATA_DIR;
  if (process.env.SCHOOLNOTIFY_LOCAL === "1") return path.join(__dirname, ".schoolnotify-data");
  return __dirname;
}

function sessionDir(remember) {
  const root = dataRoot();
  if (root !== __dirname) return path.join(root, remember ? "wa-session" : "wa-temporary");
  return path.join(root, remember ? ".wa-session" : ".wa-temporary");
}

let watchdog = null;
let retries = 0;
let client = null;
let generation = 0;
let busy = false;
let reconnect = true;
let remember = true;
let timer = null;
let ready = false;
let stopping = false;
let last = { status: "Disconnected" };

const emit = (obj) => process.stdout.write("SN:" + JSON.stringify(obj) + "\n");
function status(next, extra = {}) {
  last = { status: next, ...extra };
  emit({ event: "status", ...last });
}

async function stop(logout = false) {
  generation++;
  ready = false;
  clearTimeout(timer);
  clearTimeout(watchdog);
  const old = client;
  client = null;
  if (old) {
    if (logout) try { await old.logout(); } catch {}
    try { await old.destroy(); } catch {}
  }
  if (logout) {
    await fs.promises.rm(sessionDir(true), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

async function start(method = "qr", number = "", opts = {}) {
  if (busy) throw Error("Connection operation already running");
  busy = true;
  try {
    if (!opts.recovery) retries = 0;
    await stop();
    remember = opts.remember !== false;
    reconnect = opts.reconnect !== false;
    const g = ++generation;
    status("Connecting");
    const authPath = sessionDir(remember);
    if (!remember) await fs.promises.rm(authPath, { recursive: true, force: true });
    const chrome = browserPath();
    const args = [
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "--disable-dev-shm-usage",
    ];
    if (typeof process.getuid === "function" && process.getuid() === 0) args.push("--no-sandbox", "--disable-setuid-sandbox");
    const c = new Client({
      authStrategy: new LocalAuth({ dataPath: authPath }),
      puppeteer: {
        headless: true,
        ...(chrome ? { executablePath: chrome } : {}),
        args,
      },
      webVersionCache: { type: "none" },
      ...(method === "phone" ? { pairWithPhoneNumber: { phoneNumber: number, showNotification: true, intervalMs: 180000 } } : {}),
    });
    client = c;
    const valid = () => g === generation && client === c;
    console.error("Browser: " + (chrome || "Puppeteer default"));
    c.on("change_state", (value) => console.error("WhatsApp state: " + value));
    c.on("ready", () => console.error("WhatsApp ready"));
    c.on("qr", async (value) => {
      if (!valid() || method === "phone") return;
      try {
        const qr = await QR.toDataURL(value);
        if (valid()) status("Scan QR code", { qr });
      } catch (error) {
        if (valid()) status("Error", { detail: error.message });
      }
    });
    c.on("code", (code) => {
      if (valid()) status("Enter pairing code", { code });
    });
    const recover = () => {
      if (!valid() || ready) return;
      console.error("WhatsApp readiness timeout; attempt " + retries);
      if (reconnect && retries < 2) {
        retries++;
        status("Reconnecting", { detail: "WhatsApp initialization timed out. Retrying saved session." });
        timer = setTimeout(() => start("qr", "", { remember, reconnect, recovery: true }).catch((error) => status("Error", { detail: error.message })), 3000);
      } else {
        status("Error", { detail: "WhatsApp did not finish loading. Disconnect and link again, or inspect whatsapp-helper.log." });
      }
    };
    c.on("loading_screen", (percent, message) => {
      if (valid() && !ready) status("Loading WhatsApp", { progress: percent, detail: String(message || "") });
    });
    c.on("authenticated", () => {
      if (valid()) {
        status("Authenticated — loading");
        clearTimeout(watchdog);
        watchdog = setTimeout(recover, 90000);
      }
    });
    c.on("ready", () => {
      if (valid()) {
        clearTimeout(watchdog);
        retries = 0;
        ready = true;
        status("Connected", { phone: c.info?.wid?.user || "" });
      }
    });
    c.on("auth_failure", (message) => {
      if (valid()) {
        ready = false;
        status("Authentication failed", { detail: String(message) });
      }
    });
    c.on("disconnected", (reason) => {
      if (!valid()) return;
      ready = false;
      status("Disconnected", { detail: String(reason) });
      if (reconnect && remember && !/LOGOUT/i.test(String(reason))) {
        timer = setTimeout(() => start("qr", "", { remember, reconnect }).catch((error) => status("Error", { detail: error.message })), 5000);
      }
    });
    c.initialize().catch((error) => {
      if (!valid()) return;
      console.error(error.stack || error);
      ready = false;
      clearTimeout(watchdog);
      if (last.status === "Authenticated — loading" || last.status === "Loading WhatsApp") recover();
      else status("Error", { detail: chrome ? "Could not start WhatsApp. See whatsapp-helper.log." : "Chrome or Edge not found. Install Google Chrome and restart." });
    });
  } finally {
    busy = false;
  }
}

async function command(message) {
  switch (message.action) {
    case "status":
      return last;
    case "connect":
      await start(message.method, message.number, message);
      return last;
    case "disconnect":
      if (busy) throw Error("Connection operation in progress");
      busy = true;
      try {
        await stop(true);
        await fs.promises.rm(sessionDir(false), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
        status("Disconnected");
        return last;
      } finally {
        busy = false;
      }
    case "send":
      if (!ready || !client) throw Error("WhatsApp is not connected");
      if (message.account && message.account !== last.phone) throw Error("Connected account changed; verify before sending");
      if (!/^\d{8,15}$/.test(message.phone)) throw Error("Invalid recipient");
      {
        const id = await client.getNumberId(message.phone);
        if (!id) throw Error("Number not registered on WhatsApp");
        const result = await client.sendMessage(id._serialized, message.body);
        const messageId = result?.id?._serialized;
        if (!messageId) throw Error("WhatsApp did not return a message ID");
        return { id: messageId };
      }
    default:
      throw Error("Unknown action");
  }
}

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", async (line) => {
  let message;
  try {
    message = JSON.parse(line);
    const result = await command(message);
    emit({ id: message.id, result });
  } catch (error) {
    emit({ id: message?.id, error: String(error.message || error) });
  }
});
rl.on("close", async () => {
  if (stopping) return;
  stopping = true;
  await stop();
  process.exit(0);
});
