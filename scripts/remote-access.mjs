import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

export function readRemoteConfig(dataDir) {
  const fallback = { enabled: false, url: "", autoStart: true, autoReconnect: true, allowedIps: [], warningAccepted: false };
  const file = path.join(dataDir, "remote-access.json");
  if (!existsSync(file)) return fallback;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return {
      enabled: parsed.enabled === true,
      url: String(parsed.url || "").trim(),
      autoStart: parsed.autoStart !== false,
      autoReconnect: parsed.autoReconnect !== false,
      allowedIps: Array.isArray(parsed.allowedIps) ? parsed.allowedIps.map((item) => String(item).trim()).filter(Boolean) : [],
      warningAccepted: parsed.warningAccepted === true,
    };
  } catch {
    return fallback;
  }
}

export function readRemoteToken(dataDir) {
  const file = path.join(dataDir, "remote-access.token");
  if (!existsSync(file)) return "";
  return readFileSync(file, "utf8").trim();
}

export function writeRemoteStatus(dataDir, status, detail = "") {
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "remote-access-status.json"), JSON.stringify({
    status,
    detail,
    updatedAt: new Date().toISOString(),
  }, null, 2));
}

export function cloudflaredPath(root) {
  const bundled = process.platform === "win32"
    ? path.join(root, "runtime", "cloudflared", "cloudflared.exe")
    : path.join(root, "runtime", "cloudflared", "cloudflared");
  if (existsSync(bundled)) return bundled;
  return process.platform === "win32" ? "cloudflared.exe" : "cloudflared";
}

export function tunnelClientIp(req) {
  const value = String(req.headers["cf-connecting-ip"] || "").trim();
  return value;
}
