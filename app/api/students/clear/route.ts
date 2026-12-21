import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await readJson(request)) as { confirm?: boolean };
  if (!body.confirm) return fail("Confirm before clearing all student records.");
  await sql("delete from attendance");
  await sql("delete from students");
  return json({ ok: true });
}
