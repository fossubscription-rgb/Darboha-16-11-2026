import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { lanCertificatePath, localLanAdmin, readLanPolicy, writeLanPolicy } from "@/lib/lan-policy";
import { existsSync } from "node:fs";

export const dynamic = "force-dynamic";

function clientAddress(request: Request): string {
  return request.headers.get("x-schoolnotify-client") || "";
}

function loopback(address: string): boolean {
  return !address || address === "127.0.0.1" || address === "::1" || address === ":ffff:127.0.0.1";
}

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  if (!localLanAdmin()) return fail("School network settings are available on the local SchoolNotify computer.");
  const policy = readLanPolicy();
  return json({
    ...policy,
    certificateReady: existsSync(lanCertificatePath()),
    certificatePath: lanCertificatePath(),
    canEdit: loopback(clientAddress(request)),
  });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  if (!localLanAdmin()) return fail("School network settings are available on the local SchoolNotify computer.");
  if (!loopback(clientAddress(request))) return fail("Change school network settings on the SchoolNotify computer itself.");
  try {
    const body = (await readJson(request)) as { requireAccessCode?: boolean; allowedIps?: string[] | string; https?: boolean };
    const allowedIps = Array.isArray(body.allowedIps)
      ? body.allowedIps
      : String(body.allowedIps || "").split(/[\s,;]+/).filter(Boolean);
    for (const item of allowedIps) {
      if (!/^[0-9a-fA-F:.]+(?:\/\d{1,3})?$/.test(item)) return fail(`Not a valid computer address: ${item}`);
    }
    const policy = writeLanPolicy({
      requireAccessCode: body.requireAccessCode === true,
      allowedIps,
      https: body.https !== false,
    });
    return json({ ...policy, restartRequired: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save school network settings.");
  }
}
