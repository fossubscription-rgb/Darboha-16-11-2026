import { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const selfsigned = require("selfsigned");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function dataDir() {
  if (process.env.SCHOOLNOTIFY_DATA_DIR) return path.resolve(process.env.SCHOOLNOTIFY_DATA_DIR);
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || root, "AppData", "Local");
    return path.join(base, "FOS-SchoolNotify");
  }
  return path.join(root, ".schoolnotify-data");
}

const dir = dataDir();
const keyPath = path.join(dir, "lan-key.pem");
const certPath = path.join(dir, "lan-cert.pem");
const cerPath = path.join(dir, "lan-cert.cer");
mkdirSync(dir, { recursive: true });

if (existsSync(keyPath) && existsSync(certPath) && existsSync(cerPath)) {
  console.log(`HTTPS certificate already present: ${cerPath}`);
  process.exit(0);
}

const altNames = [
  { type: 2, value: "localhost" },
  { type: 2, value: os.hostname() },
  { type: 7, ip: "127.0.0.1" },
];
for (const entries of Object.values(os.networkInterfaces())) {
  for (const entry of entries || []) {
    if (entry.family === "IPv4" && !entry.internal) altNames.push({ type: 7, ip: entry.address });
  }
}

const generated = selfsigned.generate(
  [{ name: "commonName", value: "FOS SchoolNotify" }],
  {
    days: 825,
    keySize: 2048,
    algorithm: "sha256",
    extensions: [
      { name: "basicConstraints", cA: true },
      { name: "subjectAltName", altNames },
    ],
  },
);

writeFileSync(keyPath, generated.private, { mode: 0o600 });
writeFileSync(certPath, generated.cert);
const body = generated.cert.replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\s/g, "");
writeFileSync(cerPath, Buffer.from(body, "base64"));
console.log(`Created HTTPS certificate: ${cerPath}`);
console.log("School IT can install lan-cert.cer on approved computers so the browser trusts the school network address.");
