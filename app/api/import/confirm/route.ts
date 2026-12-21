import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql, withTransaction } from "@/lib/db";
import { normalizeStudent } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request, 4_000_000)) as {
      kind?: string;
      mode?: "update" | "replace";
      confirm?: boolean;
      day?: string;
      rows?: Record<string, string>[];
    };
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length) return fail("Preview the file before confirming.");
    if (body.kind === "attendance") {
      const day = body.day || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail("Choose an attendance date.");
      for (const row of rows) {
        const id = String(row.studentId || "").trim();
        const status = String(row.status || "Absent").trim() || "Absent";
        const found = await sql("select 1 from students where id = $1", [id]);
        if (!found.length) return fail(`Unknown student ID ${id}`);
        if (!["Absent", "Late", "Early departure", "Present"].includes(status)) return fail("Invalid status");
        await sql(
          `insert into attendance (day, id, status) values ($1, $2, $3)
           on conflict (day, id) do update set status = excluded.status`,
          [day, id, status],
        );
      }
      return json({ count: rows.length });
    }

    const mode = body.mode === "replace" ? "replace" : "update";
    if (mode === "replace" && !body.confirm) {
      return fail("Confirm before replacing all previously imported student records.");
    }
    const students = rows.map((row) =>
      normalizeStudent({
        "Student ID": row.studentId,
        "Student Name": row.studentName,
        Grade: row.grade,
        Section: row.section,
        "Parent Name": row.parentName,
        "Phone 1": row.phone1,
        "Phone 2": row.phone2,
      }),
    );
    await withTransaction(async (query) => {
      if (mode === "replace") {
        await query("delete from attendance");
        await query("delete from students");
      }
      for (const student of students) {
        await query(
          `insert into students (id, data) values ($1, $2)
           on conflict (id) do update set data = excluded.data`,
          [student["Student ID"], JSON.stringify(student)],
        );
      }
    });
    return json({ count: students.length, mode });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Import failed.");
  }
}
