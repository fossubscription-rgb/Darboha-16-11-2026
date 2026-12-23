import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dataRoot, localMode } from "./local-paths";

export type LanPolicy = {
  requireAccessCode: boolean;
  allowedIps: string[];
  https: boolean;
};

export function lanPolicyPath(): string {
  return path.join(dataRoot(), "lan-policy.json");
}

export function defaultLanPolicy(): LanPolicy {
  return { requireAccessCode: false, allowedIps: [], https: true };
}

export function readLanPolicy(): LanPolicy {
  const fallback = defaultLanPolicy();
  const file = lanPolicyPath();
  if (!existsSync(file)) return fallback;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<LanPolicy>;
    return {
      requireAccessCode: parsed.requireAccessCode === true,
      allowedIps: Array.isArray(parsed.allowedIps) ? parsed.allowedIps.map((item) => String(item).trim()).filter(Boolean) : [],
      https: parsed.https !== false,
    };
  } catch {
    return fallback;
  }
}

export function writeLanPolicy(input: Partial<LanPolicy>): LanPolicy {
  const current = readLanPolicy();
  const next: LanPolicy = {
    requireAccessCode: input.requireAccessCode === undefined ? current.requireAccessCode : input.requireAccessCode === true,
    allowedIps: input.allowedIps === undefined ? current.allowedIps : input.allowedIps.map((item) => String(item).trim()).filter(Boolean),
    https: input.https === undefined ? current.https : input.https !== false,
  };
  mkdirSync(dataRoot(), { recursive: true });
  writeFileSync(lanPolicyPath(), JSON.stringify(next, null, 2));
  return next;
}

export function lanCertificatePath(): string {
  return path.join(dataRoot(), "lan-cert.cer");
}

export function localLanAdmin(): boolean {
  return localMode() || process.env.SCHOOLNOTIFY_LOCAL === "1" || Boolean(process.env.SCHOOLNOTIFY_DATA_DIR?.trim());
}
