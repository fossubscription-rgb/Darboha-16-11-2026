import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { writeSetting } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request)) as Record<string, unknown>;
    if ("school" in body) await writeSetting("school", String(body.school || "Finland Oman School"));
    if ("apiVersion" in body) await writeSetting("apiVersion", String(body.apiVersion || "v23.0"));
    if ("testPhone" in body) await writeSetting("testPhone", String(body.testPhone || ""));
    if ("autoBackup" in body) await writeSetting("autoBackup", Boolean(body.autoBackup));
    if ("waRemember" in body) await writeSetting("waRemember", Boolean(body.waRemember));
    if ("waReconnect" in body) await writeSetting("waReconnect", Boolean(body.waReconnect));
    if (body.transport === "linked" || body.transport === "api") await writeSetting("transport", body.transport);
    return json({ ok: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save settings.");
  }
}
