import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { restoreBackup } from "@/lib/backup";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request, 8_000_000)) as { confirm?: boolean; backup?: unknown };
    if (!body.confirm) return fail("Confirm before restoring a backup.");
    const result = await restoreBackup(body.backup);
    return json({ ok: true, ...result, sent: false });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not restore the backup.");
  }
}
