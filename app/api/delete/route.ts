import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await readJson(request)) as { id?: string; confirm?: boolean };
  if (!body.confirm) return fail("Confirm deletion before removing this student.");
  if (!body.id) return fail("Student ID is required.");
  await sql("delete from students where id = $1", [body.id]);
  await sql("delete from attendance where id = $1", [body.id]);
  return json({ ok: true });
}
