const { Client, LocalAuth } = require("whatsapp-web.js");
const QR = require("qrcode");
const readline = require("readline");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

function insideOneDrive(value) {
  return /(?:^|[\\/])onedrive(?:[\\/]|$)/i.test(String(value || ""));
}

function localAppDataRoot() {
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    return path.join(base, "FOS-SchoolNotify");
  }
  const base = process.env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share");
  return path.join(base, "FOS-SchoolNotify");
}

function dataRoot() {
  const configured = String(process.env.SCHOOLNOTIFY_DATA_DIR || "").trim();
  if (configured) return path.resolve(configured);
  if (process.platform === "win32" || process.env.SCHOOLNOTIFY_LOCAL === "1" || insideOneDrive(__dirname)) return localAppDataRoot();
  return __dirname;
}

function sessionStorageRoot() {
  const configured = String(process.env.SCHOOLNOTIFY_DATA_DIR || "").trim();
  if (process.platform === "win32") {
    if (!configured || insideOneDrive(configured) || insideOneDrive(__dirname)) return localAppDataRoot();
    return path.resolve(configured);
  }
  if (configured && insideOneDrive(configured)) return localAppDataRoot();
  if (configured || process.env.SCHOOLNOTIFY_LOCAL === "1") return path.resolve(configured || path.join(__dirname, ".schoolnotify-data"));
  return __dirname;
}

function sessionDir(remember) {
  const root = sessionStorageRoot();
  if (root === __dirname) return path.join(root, remember ? ".wa-session" : ".wa-temporary");
  return path.join(root, remember ? "wa-session" : "wa-temporary");
}

function metaPath() {
  return path.join(sessionStorageRoot(), "whatsapp-connection.json");
}

function readMeta() {
  try {
    return JSON.parse(fs.readFileSync(metaPath(), "utf8"));
  } catch {
    return {};
  }
}

function writeMeta(update) {
  const root = sessionStorageRoot();
  fs.mkdirSync(root, { recursive: true });
  const next = { ...readMeta(), ...update };
  fs.writeFileSync(metaPath(), JSON.stringify(next, null, 2));
}

function browserCandidates() {
  const windowsRoots = ["ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA", "ProgramW6432"]
    .filter((key) => process.env[key])
    .map((key) => process.env[key]);
  const windows = windowsRoots.flatMap((root) => [
    path.join(root, "Google", "Chrome", "Application", "chrome.exe"),
    path.join(root, "Google", "Chrome Beta", "Application", "chrome.exe"),
    path.join(root, "Microsoft", "Edge", "Application", "msedge.exe"),
    path.join(root, "Chromium", "Application", "chrome.exe"),
  ]);
  return [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    ...windows,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/microsoft-edge",
  ].filter(Boolean);
}

function browserPath() {
  return browserCandidates().find((item) => {
    try {
      return fs.existsSync(item) && fs.statSync(item).isFile();
    } catch {
      return false;
    }
  }) || "";
}

function puppeteerVersion() {
  try {
    return require("puppeteer/package.json").version;
  } catch {
    try {
      return require("whatsapp-web.js/node_modules/puppeteer/package.json").version;
    } catch {
      return "";
    }
  }
}

function browserCommands() {
  try {
    if (process.platform === "win32") {
      const result = spawnSync("powershell.exe", [
        "-NoProfile",
        "-Command",
        "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe' OR Name='msedge.exe'\" | Select-Object -ExpandProperty CommandLine",
      ], { encoding: "utf8", windowsHide: true, timeout: 15000 });
      if (result.status !== 0) return null;
      return String(result.stdout || "");
    }
    const result = spawnSync("ps", ["-eo", "args"], { encoding: "utf8", timeout: 8000 });
    if (result.status !== 0) return null;
    return String(result.stdout || "")
      .split(/\r?\n/)
      .filter((line) => /(?:chrome|msedge|chromium)/i.test(line))
      .join("\n");
  } catch {
    return null;
  }
}

function profileInUse(profileDir) {
  const commands = browserCommands();
  if (commands == null) return true;
  const needle = profileDir.replace(/\\/g, "/").toLowerCase();
  return commands.replace(/\\/g, "/").toLowerCase().includes(needle);
}

function lockOwnerAlive(profileDir) {
  const lock = path.join(profileDir, "SingletonLock");
  try {
    if (!fs.existsSync(lock) || process.platform === "win32") return false;
    const target = fs.readlinkSync(lock);
    const match = String(target).match(/^(.*)-(\d+)$/);
    if (!match) return false;
    if (match[1] !== os.hostname()) return false;
    process.kill(Number(match[2]), 0);
    return true;
  } catch {
    return false;
  }
}

function clearStaleProfileLocks(profileDir) {
  if (!fs.existsSync(profileDir)) return false;
  if (profileInUse(profileDir) || lockOwnerAlive(profileDir)) return false;
  let cleared = false;
  for (const name of ["SingletonLock", "SingletonCookie", "SingletonSocket", "lockfile"]) {
    const file = path.join(profileDir, name);
    try {
      if (fs.existsSync(file)) {
        fs.rmSync(file, { force: true });
        cleared = true;
      }
    } catch (error) {
      console.error("Could not clear stale browser lock " + name + ": " + error.message);
    }
  }
  return cleared;
}

function migrateSession(remember) {
  const target = sessionDir(remember);
  if (fs.existsSync(target) && fs.readdirSync(target).length) return;
  const sources = [
    path.join(dataRoot(), remember ? "wa-session" : "wa-temporary"),
    path.join(__dirname, remember ? ".wa-session" : ".wa-temporary"),
    path.join(__dirname, remember ? "wa-session" : "wa-temporary"),
  ];
  for (const source of sources) {
    if (path.resolve(source) === path.resolve(target) || !fs.existsSync(source)) continue;
    try {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.cpSync(source, target, {
        recursive: true,
        filter: (from) => !/(?:^|[\\/])(SingletonLock|SingletonCookie|SingletonSocket|lockfile|DevToolsActivePort)$/.test(from),
      });
      console.error("Moved WhatsApp session out of the application folder into " + target);
      return;
    } catch (error) {
      console.error("Could not move the saved WhatsApp session: " + error.message);
    }
  }
}

function publicError(error) {
  const text = String(error && error.message ? error.message : error || "WhatsApp failed to start.");
  const first = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)[0] || "WhatsApp failed to start.";
  return first
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, "[qr image]")
    .slice(0, 280);
}

function launchFailure(error, chrome) {
  const text = String(error && (error.stack || error.message) || error);
  if (!chrome) return "Chrome or Edge was not found. Install Google Chrome, then restart SchoolNotify.";
  if (/already running|SingletonLock|profile appears to be in use|The browser is already running/i.test(text)) {
    return "The WhatsApp browser profile is locked. Close other SchoolNotify windows, then use Reset WhatsApp Connection if the lock remains.";
  }
  if (/EACCES|EPERM|permission denied/i.test(text)) {
    return "Windows blocked access to the WhatsApp browser profile. Check that the local data folder is writable.";
  }
  if (/Failed to launch|ChromeLauncher|Could not find Chrome|Browser was not found/i.test(text)) {
    return "Chrome or Edge could not start. " + publicError(error);
  }
  return publicError(error);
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
let lastMethod = "qr";
let lastNumber = "";
let last = { status: "Disconnected" };

const emit = (obj) => process.stdout.write("SN:" + JSON.stringify(obj) + "\n");
function status(next, extra = {}) {
  last = { status: next, ...extra };
  emit({ event: "status", ...last });
  if (next === "Error") writeMeta({ lastError: extra.detail || "WhatsApp connection error", lastErrorAt: new Date().toISOString() });
  if (next === "Connected") writeMeta({ lastConnectedAt: new Date().toISOString(), lastError: "", lastErrorAt: readMeta().lastErrorAt || "" });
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
    await fs.promises.rm(sessionDir(false), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

function diagnostics() {
  const chrome = browserPath();
  const saved = sessionDir(true);
  let sessionStatus = "not saved";
  try {
    if (fs.existsSync(saved) && fs.readdirSync(saved).length) sessionStatus = ready ? "authenticated session in use" : "saved session present";
  } catch {
    sessionStatus = "session folder unreadable";
  }
  const meta = readMeta();
  return {
    helperProcess: "running",
    nodeVersion: process.version,
    browserDetected: Boolean(chrome),
    browserPath: chrome || "",
    puppeteerVersion: puppeteerVersion(),
    whatsappLibrary: (() => { try { return require("whatsapp-web.js/package.json").version; } catch { return ""; } })(),
    authenticationStatus: last.status,
    authenticated: ready && last.status === "Connected",
    sessionStatus,
    sessionPath: saved,
    lastError: meta.lastError || last.detail || "",
    lastErrorAt: meta.lastErrorAt || "",
    lastConnectedAt: meta.lastConnectedAt || "",
    dataDir: dataRoot(),
    sessionRoot: sessionStorageRoot(),
    oneDriveRisk: insideOneDrive(__dirname) || insideOneDrive(dataRoot()) || insideOneDrive(sessionStorageRoot()),
  };
}

async function start(method = "qr", number = "", opts = {}) {
  if (busy) throw Error("Connection operation already running");
  busy = true;
  try {
    if (!opts.recovery) retries = 0;
    await stop();
    remember = opts.remember !== false;
    reconnect = opts.reconnect !== false;
    lastMethod = method === "phone" ? "phone" : "qr";
    lastNumber = lastMethod === "phone" ? String(number || "") : "";
    const g = ++generation;
    status("Starting WhatsApp");
    migrateSession(remember);
    const authPath = sessionDir(remember);
    fs.mkdirSync(authPath, { recursive: true });
    if (!remember) await fs.promises.rm(authPath, { recursive: true, force: true });
    const chrome = browserPath();
    if (!chrome) {
      status("Error", { detail: "Chrome or Edge was not found. Install Google Chrome, then restart SchoolNotify." });
      return;
    }
    status("Initialising Browser", { detail: "Starting " + path.basename(chrome) });
    const profileDir = path.join(authPath, "session");
    clearStaleProfileLocks(profileDir);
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
        executablePath: chrome,
        args,
      },
      webVersionCache: { type: "none" },
      ...(lastMethod === "phone" ? { pairWithPhoneNumber: { phoneNumber: lastNumber, showNotification: true, intervalMs: 180000 } } : {}),
    });
    client = c;
    const valid = () => g === generation && client === c;
    console.error("Browser: " + chrome);
    console.error("Session folder: " + authPath);
    console.error("Puppeteer: " + puppeteerVersion());
    c.on("change_state", (value) => console.error("WhatsApp state: " + value));
    c.on("ready", () => console.error("WhatsApp ready"));
    c.on("qr", async (value) => {
      if (!valid() || lastMethod === "phone") return;
      try {
        const qr = await QR.toDataURL(value);
        console.error(String(value).startsWith("https://wa.me/") ? "QR format: painted linked-device reference" : "QR format: legacy reference");
        if (valid()) status("Waiting for QR Scan", { qr, detail: "Scan this QR code with WhatsApp on the phone. The code refreshes automatically if it expires." });
      } catch (error) {
        if (valid()) status("Error", { detail: error.message });
      }
    });
    c.on("code", (code) => {
      if (!valid()) return;
      const shown = String(code || "").replace(/\s+/g, "");
      const formatted = shown.length === 8 ? shown.slice(0, 4) + "-" + shown.slice(4) : shown;
      status("Waiting for Pairing Code", {
        code: formatted,
        detail: "On the phone open WhatsApp, then Linked Devices, then Link a Device, then Link with phone number. Enter this code before it expires.",
      });
    });
    const recover = () => {
      if (!valid() || ready) return;
      console.error("WhatsApp readiness timeout; attempt " + retries);
      if (reconnect && retries < 2) {
        retries++;
        status("Reconnecting", { detail: "WhatsApp initialization timed out. Retrying saved session." });
        timer = setTimeout(() => start(lastMethod, lastNumber, { remember, reconnect, recovery: true }).catch((error) => status("Error", { detail: publicError(error) })), 3000);
      } else {
        status("Error", { detail: "WhatsApp did not finish loading. Reset the WhatsApp connection, or inspect the helper log." });
      }
    };
    c.on("loading_screen", (percent, message) => {
      if (valid() && !ready) status("Authenticating", { progress: percent, detail: String(message || "WhatsApp is loading.") });
    });
    c.on("authenticated", () => {
      if (valid()) {
        status("Authenticating", { detail: "WhatsApp accepted the login. Waiting until the account is ready to send." });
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
        status("Error", { detail: "Authentication failed. " + String(message) });
      }
    });
    c.on("disconnected", (reason) => {
      if (!valid()) return;
      ready = false;
      status("Disconnected", { detail: String(reason) });
      if (reconnect && remember && !/LOGOUT/i.test(String(reason))) {
        status("Reconnecting", { detail: "WhatsApp disconnected. Restoring the saved session." });
        timer = setTimeout(() => start("qr", "", { remember, reconnect }).catch((error) => status("Error", { detail: publicError(error) })), 5000);
      }
    });
    c.initialize().catch(async (error) => {
      if (!valid()) return;
      console.error(error.stack || error);
      ready = false;
      clearTimeout(watchdog);
      const message = String(error && (error.stack || error.message) || error);
      if (/already running|SingletonLock|profile appears to be in use/i.test(message) && clearStaleProfileLocks(profileDir)) {
        console.error("Cleared a stale browser profile lock and retrying once.");
        busy = false;
        return start(lastMethod, lastNumber, { remember, reconnect, recovery: true });
      }
      if (last.status === "Authenticating") recover();
      else status("Error", { detail: launchFailure(error, chrome) });
    });
  } finally {
    busy = false;
  }
}

async function command(message) {
  switch (message.action) {
    case "status":
      return last;
    case "diagnostics":
      return diagnostics();
    case "connect":
      await start(message.method, message.number, message);
      return last;
    case "refresh":
      await start(lastMethod || message.method || "qr", lastNumber || message.number || "", { remember, reconnect });
      return last;
    case "disconnect":
    case "reset":
      if (busy) throw Error("Connection operation in progress");
      busy = true;
      try {
        await stop(true);
        writeMeta({ sessionResetAt: new Date().toISOString() });
        status("Disconnected", { detail: message.action === "reset" ? "WhatsApp connection was reset. Student records, attendance, message history, and settings were kept." : "" });
        return last;
      } finally {
        busy = false;
      }
    case "send":
      if (!ready || !client || last.status !== "Connected") throw Error("WhatsApp is not connected");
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
