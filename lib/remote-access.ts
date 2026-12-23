import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dataRoot } from "./local-paths";

export type RemoteAccessConfig = {
  enabled: boolean;
  url: string;
  autoStart: boolean;
  autoReconnect: boolean;
  allowedIps: string[];
  warningAccepted: boolean;
};

export type RemoteAccessStatus = {
  status: "Disabled" | "Disconnected" | "Starting" | "Connected" | "Reconnecting" | "Error";
  detail: string;
  updatedAt: string;
};

export function remoteConfigPath(): string {
  return path.join(dataRoot(), "remote-access.json");
}

export function remoteTokenPath(): string {
  return path.join(dataRoot(), "remote-access.token");
}

export function remoteStatusPath(): string {
  return path.join(dataRoot(), "remote-access-status.json");
}

export function defaultRemoteConfig(): RemoteAccessConfig {
  return { enabled: false, url: "", autoStart: true, autoReconnect: true, allowedIps: [], warningAccepted: false };
}

export function readRemoteConfig(): RemoteAccessConfig {
  const fallback = defaultRemoteConfig();
  const file = remoteConfigPath();
  if (!existsSync(file)) return fallback;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<RemoteAccessConfig>;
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

export function remoteTokenConfigured(): boolean {
  const file = remoteTokenPath();
  return existsSync(file) && readFileSync(file, "utf8").trim().length > 20;
}

export function writeRemoteConfig(input: Partial<RemoteAccessConfig>, token?: string): RemoteAccessConfig {
  const current = readRemoteConfig();
  const next: RemoteAccessConfig = {
    enabled: input.enabled === undefined ? current.enabled : input.enabled === true,
    url: input.url === undefined ? current.url : String(input.url).trim(),
    autoStart: input.autoStart === undefined ? current.autoStart : input.autoStart !== false,
    autoReconnect: input.autoReconnect === undefined ? current.autoReconnect : input.autoReconnect !== false,
    allowedIps: input.allowedIps === undefined ? current.allowedIps : input.allowedIps.map((item) => String(item).trim()).filter(Boolean),
    warningAccepted: input.warningAccepted === undefined ? current.warningAccepted : input.warningAccepted === true,
  };
  if (next.url && !/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/.*)?$/i.test(next.url)) {
    throw new Error("Remote Access URL must start with https://");
  }
  mkdirSync(dataRoot(), { recursive: true });
  writeFileSync(remoteConfigPath(), JSON.stringify(next, null, 2));
  if (typeof token === "string" && token.trim()) writeFileSync(remoteTokenPath(), `${token.trim()}\n`, { mode: 0o600 });
  return next;
}

export function readRemoteStatus(): RemoteAccessStatus {
  const fallback: RemoteAccessStatus = { status: "Disabled", detail: "", updatedAt: "" };
  const file = remoteStatusPath();
  if (!existsSync(file)) return fallback;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<RemoteAccessStatus>;
    const status = parsed.status;
    if (status === "Disabled" || status === "Disconnected" || status === "Starting" || status === "Connected" || status === "Reconnecting" || status === "Error") {
      return { status, detail: String(parsed.detail || ""), updatedAt: String(parsed.updatedAt || "") };
    }
  } catch {
    return fallback;
  }
  return fallback;
}
