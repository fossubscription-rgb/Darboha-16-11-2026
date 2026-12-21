import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";
import { processDueJobs } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await readJson(request)) as { id?: string };
  if (!body.id) return fail("Message ID is required.");
  await sql("update jobs set state = 'Queued', detail = '' where id = $1 and state in ('Failed', 'Pending', 'Failed / verify before retry')", [body.id]);
  await processDueJobs();
  return json({ ok: true });
}
