import { cpSync, mkdirSync, rmSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { verifyWindowsNative } from "./windows-native.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "windows-package");
const stage = path.join(outDir, "FOS-SchoolNotify");
const zipPath = path.join(outDir, "FOS_SchoolNotify_Windows.zip");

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
  "vendor",
  "bridge.cjs",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next.config.ts",
  "next-env.d.ts",
  "README.md",
  "INSTALL.txt",
  "Install_SchoolNotify.bat",
  "Upgrade_SchoolNotify.bat",
  "Start_SchoolNotify.bat",
  "Stop_SchoolNotify.bat",
  "Start_SchoolNotify_LAN.bat",
  "Backup_SchoolNotify.bat",
  "Restore_SchoolNotify.bat",
  "Migrate_Existing_Data.bat",
  "Create_Desktop_Shortcut.ps1",
  "Use_Local_Node.bat",
  "Join_Windows_Zip.bat",
  "local-secrets.env.example",
];

for (const item of include) {
  const from = path.join(root, item);
  if (!existsSync(from)) throw new Error(`Missing package file: ${item}`);
  cpSync(from, path.join(stage, item), { recursive: true });
}

for (const extra of ["node_modules", ".next", "runtime"]) {
  const from = path.join(root, "windows-package-assets", extra);
  if (!existsSync(from)) continue;
  cpSync(from, path.join(stage, extra), {
    recursive: true,
    dereference: true,
    filter: (source) => !source.includes(`${path.sep}.next${path.sep}dev`) && !source.includes(`${path.sep}.next${path.sep}cache`),
  });
}

const packagedLibrary = path.join(stage, "node_modules", "whatsapp-web.js");
if (existsSync(packagedLibrary)) {
  rmSync(packagedLibrary, { recursive: true, force: true });
  cpSync(path.join(root, "vendor", "whatsapp-web.js"), packagedLibrary, { recursive: true, dereference: true });
}

const verified = verifyWindowsNative(stage);
console.log(`Windows native dependencies verified for Next.js ${verified.nextVersion}.`);
const cloudflared = path.join(stage, "runtime", "cloudflared", "cloudflared.exe");
if (!existsSync(cloudflared)) throw new Error("The Windows package is missing cloudflared.exe.");

const forbidden = [
  "local-secrets.env",
  ".wa-session",
  ".wa-temporary",
  ".pglite",
  ".schoolnotify-data",
  "students-updated.xlsx",
];
for (const name of forbidden) {
  if (existsSync(path.join(stage, name))) throw new Error(`Refusing to package ${name}`);
}

const zipped = spawnSync("zip", ["-r", "-q", zipPath, "FOS-SchoolNotify"], { cwd: outDir, stdio: "inherit" });
if (zipped.status !== 0) throw new Error("Could not create the Windows ZIP package.");
console.log(`${zipPath} ${statSync(zipPath).size}`);
