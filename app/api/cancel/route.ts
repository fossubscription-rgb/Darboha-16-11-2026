import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await readJson(request)) as { id?: string };
  if (!body.id) return fail("Message ID is required.");
  await sql("update jobs set state = 'Canceled' where id = $1 and state = 'Queued'", [body.id]);
  return json({ ok: true });
}
