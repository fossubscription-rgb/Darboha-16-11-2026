import { cpSync, existsSync, mkdirSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { installWindowsNativePackages, removeLinuxOnlyPackages, verifyWindowsNative } from "./windows-native.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assets = path.join(root, "windows-package-assets");
const cacheDir = path.join(assets, "native-cache");

if (!existsSync(path.join(root, ".next", "BUILD_ID"))) {
  const built = spawnSync(process.execPath, [path.join(root, "node_modules", "next", "dist", "bin", "next"), "build"], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, SCHOOLNOTIFY_LOCAL: "1", DATABASE_URL: "", CURSOR_APP_ID: "" },
  });
  if (built.status !== 0) throw new Error("SchoolNotify must be built before the Windows package is created.");
}

mkdirSync(assets, { recursive: true });
for (const name of ["node_modules", ".next"]) {
  rmSync(path.join(assets, name), { recursive: true, force: true });
}
cpSync(path.join(root, "node_modules"), path.join(assets, "node_modules"), {
  recursive: true,
  dereference: true,
  filter: (source) => !source.includes(`${path.sep}.next${path.sep}dev`) && !source.includes(`${path.sep}.cache`),
});
cpSync(path.join(root, ".next"), path.join(assets, ".next"), {
  recursive: true,
  filter: (source) => !source.includes(`${path.sep}.next${path.sep}dev`) && !source.includes(`${path.sep}.next${path.sep}cache`),
});
cpSync(path.join(root, "package.json"), path.join(assets, "package.json"));
cpSync(path.join(root, "package-lock.json"), path.join(assets, "package-lock.json"));

const stagedModules = path.join(assets, "node_modules");
const library = path.join(stagedModules, "whatsapp-web.js");
rmSync(library, { recursive: true, force: true });
cpSync(path.join(root, "vendor", "whatsapp-web.js"), library, { recursive: true, dereference: true });

const installed = installWindowsNativePackages(stagedModules, cacheDir);
const removed = removeLinuxOnlyPackages(stagedModules);
const verified = verifyWindowsNative(assets);
console.log(`Removed Linux-only packages: ${removed.join(", ") || "none"}`);
console.log(`Installed Windows packages: ${installed.join(", ")}`);
console.log(`Verified Next.js ${verified.nextVersion} with ${verified.swcBinary}`);

const cloudflaredDir = path.join(assets, "runtime", "cloudflared");
const cloudflaredExe = path.join(cloudflaredDir, "cloudflared.exe");
mkdirSync(cloudflaredDir, { recursive: true });
if (!existsSync(cloudflaredExe)) {
  const downloaded = spawnSync("curl", ["-fsSL", "-o", cloudflaredExe, "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"], {
    stdio: "inherit",
  });
  if (downloaded.status !== 0) throw new Error("Could not download cloudflared.exe for the Windows package.");
}
const header = readFileSync(cloudflaredExe).subarray(0, 2).toString("utf8");
if (header !== "MZ") throw new Error("Bundled cloudflared.exe is not a Windows program.");
writeFileSync(path.join(cloudflaredDir, "VERSION.txt"), "cloudflared windows amd64\n");
console.log(`Bundled ${cloudflaredExe}`);
