import { mkdirSync } from "node:fs";
import path from "node:path";

export function localMode(): boolean {
  return process.env.SCHOOLNOTIFY_LOCAL === "1";
}

export function dataRoot(): string {
  const configured = process.env.SCHOOLNOTIFY_DATA_DIR?.trim();
  if (configured) return path.resolve(configured);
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
  if (process.env.SCHOOLNOTIFY_DATA_DIR?.trim() || localMode()) {
    return path.join(ensureDataRoot(), "logs", "whatsapp-helper.log");
  }
  return path.join(process.cwd(), "whatsapp-helper.log");
}

export function sessionRoot(remember = true): string {
  if (process.env.SCHOOLNOTIFY_DATA_DIR?.trim() || localMode()) {
    return path.join(/*turbopackIgnore: true*/ ensureDataRoot(), remember ? "wa-session" : "wa-temporary");
  }
  return path.join(/*turbopackIgnore: true*/ process.cwd(), remember ? ".wa-session" : ".wa-temporary");
}

export function legacySessionRoot(remember = true): string {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), remember ? ".wa-session" : ".wa-temporary");
}
