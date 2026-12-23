import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const dataDir = path.resolve(process.env.SCHOOLNOTIFY_DATA_DIR || path.join(process.env.LOCALAPPDATA || process.cwd(), "FOS-SchoolNotify"));
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.join(dataDir, "backups", `pre-upgrade-${stamp}`);
mkdirSync(target, { recursive: true });

const names = [
  "pglite",
  "wa-session",
  "wa-temporary",
  "lan-policy.json",
  "lan-access.txt",
  "remote-access.json",
  "remote-access.token",
  "local-secrets.env",
];

let copied = 0;
for (const name of names) {
  const from = path.join(dataDir, name);
  if (!existsSync(from)) continue;
  cpSync(from, path.join(target, name), { recursive: true });
  copied += 1;
}

if (!copied) {
  console.log("No existing school data folder needed a backup.");
  process.exit(0);
}
console.log(`Backed up existing school data to ${target}`);
