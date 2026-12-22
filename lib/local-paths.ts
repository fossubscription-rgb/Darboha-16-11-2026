import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export function localMode(): boolean {
  return process.env.SCHOOLNOTIFY_LOCAL === "1";
}

export function localAppDataRoot(): string {
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA?.trim() || path.join(os.homedir(), "AppData", "Local");
    return path.join(base, "FOS-SchoolNotify");
  }
  const base = process.env.XDG_DATA_HOME?.trim() || path.join(os.homedir(), ".local", "share");
  return path.join(base, "FOS-SchoolNotify");
}

export function insideOneDrive(value: string): boolean {
  return /(?:^|[\\/])onedrive(?:[\\/]|$)/i.test(value);
}

export function dataRoot(): string {
  const configured = process.env.SCHOOLNOTIFY_DATA_DIR?.trim();
  if (configured) return path.resolve(configured);
  if (process.platform === "win32" || localMode() || insideOneDrive(process.cwd())) return localAppDataRoot();
  return path.resolve(process.cwd(), ".schoolnotify-data");
}

export function ensureDataRoot(): string {
  const root = dataRoot();
  mkdirSync(path.join(root, "logs"), { recursive: true });
  mkdirSync(path.join(root, "backups"), { recursive: true });
  mkdirSync(path.join(root, "pglite"), { recursive: true });
  return root;
}

export function helperLogPath(): string {
  if (process.env.SCHOOLNOTIFY_DATA_DIR?.trim() || localMode() || process.platform === "win32") {
    return path.join(ensureDataRoot(), "logs", "whatsapp-helper.log");
  }
  return path.join(process.cwd(), "whatsapp-helper.log");
}

export function sessionStorageRoot(): string {
  const configured = process.env.SCHOOLNOTIFY_DATA_DIR?.trim();
  if (process.platform === "win32") {
    if (!configured || insideOneDrive(configured) || insideOneDrive(process.cwd())) return localAppDataRoot();
    return path.resolve(configured);
  }
  if (configured && insideOneDrive(configured)) return localAppDataRoot();
  if (configured || localMode()) return ensureDataRoot();
  return path.resolve(/*turbopackIgnore: true*/ process.cwd());
}

export function sessionRoot(remember = true): string {
  const root = sessionStorageRoot();
  if (root === path.resolve(/*turbopackIgnore: true*/ process.cwd()) && !process.env.SCHOOLNOTIFY_DATA_DIR?.trim() && !localMode() && process.platform !== "win32") {
    return path.join(/*turbopackIgnore: true*/ root, remember ? ".wa-session" : ".wa-temporary");
  }
  mkdirSync(root, { recursive: true });
  return path.join(/*turbopackIgnore: true*/ root, remember ? "wa-session" : "wa-temporary");
}

export function legacySessionRoot(remember = true): string {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), remember ? ".wa-session" : ".wa-temporary");
}

export function connectionMetaPath(): string {
  return path.join(sessionStorageRoot(), "whatsapp-connection.json");
}

export function logDirectory(): string {
  return path.dirname(helperLogPath());
}
