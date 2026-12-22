import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { dataRoot, helperLogPath, insideOneDrive, sessionRoot } from "./local-paths";
import { readSettings } from "./school";
import { getBridge, readConnectionMeta, savedLinkedSession } from "./wa-bridge";

export type DiagnosticReport = {
  generatedAt: string;
  helperRunning: boolean;
  helperStatus: string;
  helperDetail: string;
  nodeVersion: string;
  browserDetected: boolean;
  browserPath: string;
  puppeteerVersion: string;
  whatsappLibrary: string;
  authenticationStatus: string;
  authenticated: boolean;
  sessionStatus: string;
  savedSession: boolean;
  lastError: string;
  lastErrorAt: string;
  lastConnectedAt: string;
  dataDir: string;
  sessionPath: string;
  oneDriveRisk: boolean;
  transport: string;
  apiReady: boolean;
  log: string[];
};

function redact(line: string): string {
  return line
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/(token|secret|password|authorization)\s*[:=]\s*\S+/gi, "$1=[redacted]")
    .replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, "[qr image]")
    .replace(/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b/g, "[pairing code]")
    .replace(/\b\d{8,15}\b/g, "[number]");
}

function logTail(): string[] {
  const file = helperLogPath();
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).slice(-80).map(redact);
}

function browserCandidates(): string[] {
  const windowsRoots = ["ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA", "ProgramW6432"]
    .map((key) => process.env[key])
    .filter((value): value is string => Boolean(value));
  return [
    process.env.PUPPETEER_EXECUTABLE_PATH || "",
    process.env.CHROME_PATH || "",
    ...windowsRoots.flatMap((root) => [
      path.join(root, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(root, "Microsoft", "Edge", "Application", "msedge.exe"),
    ]),
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/microsoft-edge",
  ].filter(Boolean);
}

function detectBrowser(): string {
  return browserCandidates().find((item) => existsSync(item)) || "";
}

function packageVersion(name: string): string {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), "node_modules", name, "package.json"), "utf8")).version || "";
  } catch {
    return "";
  }
}

export async function collectDiagnostics(): Promise<DiagnosticReport> {
  const settings = await readSettings();
  const bridge = getBridge();
  const meta = readConnectionMeta();
  let helperInfo: Record<string, unknown> = {};
  if (bridge.running()) {
    try {
      helperInfo = (await bridge.call("diagnostics", {}, 15000)) as Record<string, unknown>;
    } catch {
      helperInfo = {};
    }
  }
  const browser = String(helperInfo.browserPath || detectBrowser());
  const authenticated = bridge.state.status === "Connected";
  return {
    generatedAt: new Date().toISOString(),
    helperRunning: bridge.running(),
    helperStatus: bridge.state.status,
    helperDetail: bridge.state.detail || "",
    nodeVersion: process.version,
    browserDetected: Boolean(browser),
    browserPath: browser,
    puppeteerVersion: String(helperInfo.puppeteerVersion || packageVersion("puppeteer")),
    whatsappLibrary: String(helperInfo.whatsappLibrary || packageVersion("whatsapp-web.js")),
    authenticationStatus: authenticated ? "Connected" : bridge.state.status,
    authenticated,
    sessionStatus: savedLinkedSession() ? (authenticated ? "authenticated session in use" : "saved session present") : "not saved",
    savedSession: savedLinkedSession(),
    lastError: redact(String(meta.lastError || (bridge.state.status === "Error" ? bridge.state.detail || "" : ""))),
    lastErrorAt: String(meta.lastErrorAt || ""),
    lastConnectedAt: String(meta.lastConnectedAt || ""),
    dataDir: dataRoot(),
    sessionPath: sessionRoot(true),
    oneDriveRisk: insideOneDrive(process.cwd()) || insideOneDrive(dataRoot()) || insideOneDrive(sessionRoot(true)),
    transport: String(settings.transport || "linked"),
    apiReady: Boolean(settings.whatsappConfigured),
    log: logTail(),
  };
}

export function openLogFolder(): { opened: boolean; folder: string } {
  const folder = path.dirname(helperLogPath());
  if (process.platform === "win32") {
    const result = spawnSync("explorer.exe", [folder], { windowsHide: true });
    return { opened: result.status === 0 || result.status === null, folder };
  }
  const opener = process.platform === "darwin" ? "open" : "xdg-open";
  const result = spawnSync(opener, [folder], { timeout: 5000 });
  return { opened: result.status === 0, folder };
}
