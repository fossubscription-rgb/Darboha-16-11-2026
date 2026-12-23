import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export function normalizeAddress(address) {
  const value = String(address || "").trim().toLowerCase();
  if (value.startsWith("::ffff:")) return value.slice(7);
  return value;
}

export function isLoopback(address) {
  const value = normalizeAddress(address);
  return value === "127.0.0.1" || value === "::1" || value.startsWith("127.");
}

function ipv4ToInt(address) {
  const parts = address.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

export function isPrivateAddress(address) {
  const value = normalizeAddress(address);
  if (isLoopback(value)) return true;
  if (value.includes(":")) {
    return value === "::1" || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80:");
  }
  const ip = ipv4ToInt(value);
  if (ip === null) return false;
  const inRange = (base, bits) => {
    const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
    return (ip & mask) === (ipv4ToInt(base) & mask);
  };
  return inRange("10.0.0.0", 8) || inRange("172.16.0.0", 12) || inRange("192.168.0.0", 16) || inRange("169.254.0.0", 16);
}

export function addressAllowed(address, allowedIps) {
  const value = normalizeAddress(address);
  if (isLoopback(value)) return true;
  if (!Array.isArray(allowedIps) || allowedIps.length === 0) return isPrivateAddress(value);
  return allowedIps.some((entry) => {
    const rule = normalizeAddress(entry);
    if (!rule.includes("/")) return rule === value;
    const [base, bitsText] = rule.split("/");
    const bits = Number(bitsText);
    const ip = ipv4ToInt(value);
    const network = ipv4ToInt(base);
    if (ip === null || network === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
    const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
    return (ip & mask) === (network & mask);
  });
}

export function readLanPolicy(dataDir) {
  const fallback = { requireAccessCode: false, allowedIps: [], https: true };
  const file = path.join(dataDir, "lan-policy.json");
  if (!existsSync(file)) return fallback;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return {
      requireAccessCode: parsed.requireAccessCode === true,
      allowedIps: Array.isArray(parsed.allowedIps) ? parsed.allowedIps.map((item) => String(item).trim()).filter(Boolean) : [],
      https: parsed.https !== false,
    };
  } catch {
    return fallback;
  }
}

export function deniedPage(message) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SchoolNotify school network</title>
  <style>body{font:16px Segoe UI,Arial,sans-serif;background:#f1f5f9;color:#24354a}main{max-width:460px;margin:12vh auto;background:#fff;padding:24px;border-radius:12px}</style>
  </head><body><main><h1>Finland Oman School</h1><p>${message}</p></main></body></html>`;
}
