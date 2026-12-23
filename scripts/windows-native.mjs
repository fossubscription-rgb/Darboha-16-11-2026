import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const WINDOWS_PACKAGES = [
  { name: "@next/swc-win32-x64-msvc", versionFrom: ["next"] },
  { name: "@next/safe-image-optimization-win32-x64-msvc", versionFrom: ["@next/safe-image-optimization", "next"] },
  { name: "@img/sharp-win32-x64", versionFrom: ["sharp"] },
  { name: "@img/sharp-libvips-win32-x64", versionFrom: ["@img/sharp-libvips-linux-x64", "sharp"] },
  { name: "@typescript/typescript-win32-x64", versionFrom: ["typescript"] },
];

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function packageVersion(nodeModules, names) {
  for (const name of names) {
    const file = path.join(nodeModules, name, "package.json");
    if (existsSync(file)) return readJson(file).version;
  }
  return "";
}

function walkPackages(nodeModules, visit) {
  if (!existsSync(nodeModules)) return;
  for (const entry of readdirSync(nodeModules)) {
    const full = path.join(nodeModules, entry);
    if (!statSync(full).isDirectory()) continue;
    if (entry.startsWith("@")) {
      for (const child of readdirSync(full)) {
        const scoped = path.join(full, child);
        if (statSync(scoped).isDirectory()) visit(scoped, `${entry}/${child}`);
      }
    } else {
      visit(full, entry);
    }
  }
}

export function linuxOnlyPackage(packageDir) {
  const file = path.join(packageDir, "package.json");
  if (!existsSync(file)) return false;
  const pkg = readJson(file);
  const osList = Array.isArray(pkg.os) ? pkg.os : [];
  const cpuList = Array.isArray(pkg.cpu) ? pkg.cpu : [];
  const linuxOs = osList.some((item) => item === "linux" || item === "linuxmusl" || String(item).includes("linux"));
  const windowsOs = osList.some((item) => item === "win32");
  if (linuxOs && !windowsOs) return true;
  if (cpuList.length && !cpuList.includes("x64") && cpuList.every((item) => item !== "x64")) return false;
  return false;
}

export function removeLinuxOnlyPackages(nodeModules) {
  const removed = [];
  walkPackages(nodeModules, (dir, name) => {
    if (!linuxOnlyPackage(dir)) return;
    rmSync(dir, { recursive: true, force: true });
    removed.push(name);
  });
  return removed;
}

function extractPack(tarball, destination) {
  const temp = mkdtempSync(path.join(os.tmpdir(), "fos-native-"));
  const extracted = spawnSync("tar", ["-xzf", tarball, "-C", temp], { encoding: "utf8" });
  if (extracted.status !== 0) throw new Error(`Could not extract ${path.basename(tarball)}: ${extracted.stderr}`);
  const unpacked = path.join(temp, "package");
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(path.dirname(destination), { recursive: true });
  cpSync(unpacked, destination, { recursive: true });
  rmSync(temp, { recursive: true, force: true });
}

export function installWindowsNativePackages(nodeModules, cacheDir) {
  mkdirSync(cacheDir, { recursive: true });
  const installed = [];
  for (const item of WINDOWS_PACKAGES) {
    const version = packageVersion(nodeModules, item.versionFrom) || packageVersion(nodeModules, [item.name]);
    if (!version) {
      if (item.name.includes("libvips") || item.name.includes("safe-image") || item.name.includes("typescript")) continue;
      throw new Error(`Could not determine the version for ${item.name}.`);
    }
    const destination = path.join(nodeModules, item.name);
    const packed = spawnSync("npm", ["pack", `${item.name}@${version}`, "--pack-destination", cacheDir, "--silent"], {
      encoding: "utf8",
    });
    if (packed.status !== 0) {
      if (item.name === "@img/sharp-libvips-win32-x64") continue;
      throw new Error(`Could not download ${item.name}@${version}: ${packed.stderr || packed.stdout}`);
    }
    const tarball = packed.stdout.trim().split(/\r?\n/).filter(Boolean).at(-1);
    const tarballPath = path.isAbsolute(tarball) ? tarball : path.join(cacheDir, tarball);
    extractPack(tarballPath, destination);
    installed.push(`${item.name}@${version}`);
  }
  return installed;
}

function peMachine(file) {
  const buffer = readFileSync(file);
  if (buffer.length < 64 || buffer.toString("ascii", 0, 2) !== "MZ") return "";
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.toString("ascii", peOffset, peOffset + 4) !== "PE\0\0") return "";
  const machine = buffer.readUInt16LE(peOffset + 4);
  if (machine === 0x8664) return "x64";
  if (machine === 0xaa64) return "arm64";
  return `unknown-${machine}`;
}

function findNativeBinaries(root) {
  const found = [];
  const stack = [root];
  while (stack.length) {
    const current = stack.pop();
    if (!existsSync(current)) continue;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.name.endsWith(".node") || entry.name.endsWith(".dll") || entry.name.endsWith(".exe")) found.push(full);
    }
  }
  return found;
}

export function verifyWindowsNative(appRoot) {
  const nodeModules = path.join(appRoot, "node_modules");
  const nextVersion = packageVersion(nodeModules, ["next"]);
  if (!nextVersion) throw new Error("Next.js is not installed.");
  const swcDir = path.join(nodeModules, "@next", "swc-win32-x64-msvc");
  const swcPackage = path.join(swcDir, "package.json");
  if (!existsSync(swcPackage)) {
    throw new Error(`@next/swc-win32-x64-msvc was not installed. Next.js ${nextVersion} needs that Windows x64 compiler.`);
  }
  const swcVersion = readJson(swcPackage).version;
  if (swcVersion !== nextVersion) {
    throw new Error(`Windows SWC version ${swcVersion} does not match Next.js ${nextVersion}.`);
  }
  const swcBinary = findNativeBinaries(swcDir).find((file) => file.endsWith(".node"));
  if (!swcBinary) throw new Error("The Windows SWC binary file is missing.");
  if (peMachine(swcBinary) !== "x64") throw new Error("The packaged SWC binary is not a Windows x64 file.");

  const linuxLeft = [];
  walkPackages(nodeModules, (dir, name) => {
    if (linuxOnlyPackage(dir)) linuxLeft.push(name);
  });
  if (linuxLeft.length) throw new Error(`Linux-only packages are still in the Windows package: ${linuxLeft.join(", ")}`);

  const required = [
    ["@img/sharp-win32-x64", packageVersion(nodeModules, ["sharp"])],
    ["@typescript/typescript-win32-x64", packageVersion(nodeModules, ["typescript"])],
  ];
  for (const [name, version] of required) {
    if (!version) continue;
    const file = path.join(nodeModules, name, "package.json");
    if (!existsSync(file)) throw new Error(`${name} is missing from the Windows package.`);
    if (readJson(file).version !== version) throw new Error(`${name} does not match version ${version}.`);
  }

  const windowsRoots = [
    swcDir,
    path.join(nodeModules, "@next", "safe-image-optimization-win32-x64-msvc"),
    path.join(nodeModules, "@img", "sharp-win32-x64"),
    path.join(nodeModules, "@img", "sharp-libvips-win32-x64"),
    path.join(nodeModules, "@typescript", "typescript-win32-x64"),
  ];
  const foreign = [];
  for (const root of windowsRoots) {
    if (!existsSync(root)) continue;
    for (const binary of findNativeBinaries(root)) {
      if (!binary.endsWith(".node") && !binary.endsWith(".dll")) continue;
      if (peMachine(binary) !== "x64") foreign.push(path.relative(nodeModules, binary));
    }
  }
  if (foreign.length) {
    throw new Error(`Windows native files are not x64 binaries: ${foreign.slice(0, 8).join(", ")}`);
  }
  const sharpBinary = existsSync(path.join(nodeModules, "@img", "sharp-win32-x64"))
    ? findNativeBinaries(path.join(nodeModules, "@img", "sharp-win32-x64")).find((file) => file.endsWith(".node"))
    : "";
  if (packageVersion(nodeModules, ["sharp"]) && !sharpBinary) {
    throw new Error("The Windows x64 Sharp binary is missing.");
  }

  return {
    nextVersion,
    swcVersion,
    swcBinary: path.relative(appRoot, swcBinary),
  };
}
