import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "windows-package");
const stage = path.join(outDir, "FOS-SchoolNotify");
const zipPath = path.join(outDir, "FOS-SchoolNotify-Windows-Local.zip");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });

const include = [
  "app",
  "components",
  "cursor",
  "lib",
  "migrations",
  "public",
  "scripts",
  "bridge.cjs",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next.config.ts",
  "next-env.d.ts",
  "cursor-app.json",
  "README.md",
  "INSTALL.txt",
  "Install_SchoolNotify.bat",
  "Start_SchoolNotify.bat",
  "Start_SchoolNotify_LAN.bat",
  "Migrate_Existing_Data.bat",
  "Create_Desktop_Shortcut.ps1",
  "local-secrets.env.example",
];

for (const item of include) {
  const from = path.join(root, item);
  if (!existsSync(from)) throw new Error(`Missing package file: ${item}`);
  cpSync(from, path.join(stage, item), { recursive: true });
}

const zipped = spawnSync("zip", ["-r", zipPath, "FOS-SchoolNotify"], { cwd: outDir, stdio: "inherit" });
if (zipped.status !== 0) throw new Error("Could not create the Windows ZIP package.");
console.log(zipPath);
