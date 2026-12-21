import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";
import { normalizeStudent } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const student = normalizeStudent((await readJson(request)) as Record<string, unknown>);
    await sql(
      `insert into students (id, data) values ($1, $2)
       on conflict (id) do update set data = excluded.data`,
      [student["Student ID"], JSON.stringify(student)],
    );
    return json({ ok: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save student.");
  }
}
