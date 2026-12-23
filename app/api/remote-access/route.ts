import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { localLanAdmin } from "@/lib/lan-policy";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { dataRoot } from "@/lib/local-paths";
import { readRemoteConfig, readRemoteStatus, remoteTokenConfigured, writeRemoteConfig } from "@/lib/remote-access";

export const dynamic = "force-dynamic";

function clientAddress(request: Request): string {
  return request.headers.get("x-schoolnotify-client") || "";
}

function loopback(address: string): boolean {
  return !address || address === "127.0.0.1" || address === "::1" || address === ":ffff:127.0.0.1";
}

function localAdmin(request: Request): boolean {
  return request.headers.get("x-schoolnotify-remote") !== "1" && loopback(clientAddress(request));
}

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  if (!localLanAdmin()) return fail("Remote access settings are available on the local SchoolNotify computer.");
  const config = readRemoteConfig();
  const status = readRemoteStatus();
  return json({
    ...config,
    tokenConfigured: remoteTokenConfigured(),
    connectionStatus: config.enabled ? status.status : "Disabled",
    connectionDetail: status.detail,
    canEdit: localAdmin(request),
  });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  if (!localLanAdmin()) return fail("Remote access settings are available on the local SchoolNotify computer.");
  if (!localAdmin(request)) return fail("Change remote access settings on the SchoolNotify computer itself.");
  try {
    const body = (await readJson(request)) as {
      enabled?: boolean;
      url?: string;
      token?: string;
      autoStart?: boolean;
      autoReconnect?: boolean;
      allowedIps?: string[] | string;
      warningAccepted?: boolean;
    };
    if (body.enabled === true && body.warningAccepted !== true && !readRemoteConfig().warningAccepted) {
      return fail("Confirm the public access warning before enabling remote access.");
    }
    const allowedIps = Array.isArray(body.allowedIps)
      ? body.allowedIps
      : String(body.allowedIps || "").split(/[\s,;]+/).filter(Boolean);
    for (const item of allowedIps) {
      if (!/^[0-9a-fA-F:.]+(?:\/\d{1,3})?$/.test(item)) return fail(`Not a valid computer address: ${item}`);
    }
    if (body.enabled === true && !String(body.url || readRemoteConfig().url).startsWith("https://")) {
      return fail("Enter the permanent HTTPS Remote Access URL before enabling remote access.");
    }
    if (body.enabled === true && !String(body.token || "").trim() && !remoteTokenConfigured()) {
      return fail("Paste the Cloudflare tunnel token before enabling remote access.");
    }
    const config = writeRemoteConfig({
      enabled: body.enabled === true,
      url: body.url,
      autoStart: body.autoStart !== false,
      autoReconnect: body.autoReconnect !== false,
      allowedIps,
      warningAccepted: body.warningAccepted === true || readRemoteConfig().warningAccepted,
    }, body.token);
    if (config.enabled) writeFileSync(path.join(dataRoot(), "remote-access-connect"), "1");
    return json({ ...config, tokenConfigured: remoteTokenConfigured() });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save remote access settings.");
  }
}
