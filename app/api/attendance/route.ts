import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request)) as { day?: string; id?: string; status?: string };
    if (!body.day || !body.id) return fail("Date and student ID are required.");
    const found = await sql("select 1 from students where id = $1", [body.id]);
    if (!found.length) return fail("Unknown ID");
    if (!["Absent", "Late", "Early departure", "Present"].includes(body.status || "")) return fail("Invalid status");
    await sql(
      `insert into attendance (day, id, status) values ($1, $2, $3)
       on conflict (day, id) do update set status = excluded.status`,
      [body.day, body.id, body.status],
    );
    return json({ ok: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save attendance.");
  }
}
