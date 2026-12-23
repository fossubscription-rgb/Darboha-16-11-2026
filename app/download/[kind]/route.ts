import { requireViewer, fail } from "@/lib/auth";
import { collectDiagnostics } from "@/lib/wa-diagnostics";
import { exportBackup } from "@/lib/backup";
import { workbookBuffer, IMPORT_HEADERS } from "@/lib/import";
import { listJobs, listStudents } from "@/lib/school";

export const dynamic = "force-dynamic";

function fileResponse(buffer: Buffer, filename: string): Response {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
    },
  });
}

export async function GET(request: Request, context: { params: Promise<{ kind: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { kind } = await context.params;
  if (kind === "students-template") return fileResponse(await workbookBuffer([...IMPORT_HEADERS], []), "students-template.xlsx");
  if (kind === "attendance-template") {
    return fileResponse(await workbookBuffer(["Student ID", "Status"], []), "attendance-template.xlsx");
  }
  if (kind === "students") {
    const students = await listStudents();
    return fileResponse(
      await workbookBuffer(
        [...IMPORT_HEADERS],
        students.map((student) => ({ ...student })),
      ),
      "students.xlsx",
    );
  }
  if (kind === "history") {
    const jobs = await listJobs();
    return fileResponse(
      await workbookBuffer(
        ["Date", "Phone", "Students", "Message", "State", "Detail"],
        jobs.map((job) => {
          const data = JSON.parse(job.data) as { day: string; phone: string; ids: string[]; body: string };
          return {
            Date: data.day,
            Phone: data.phone,
            Students: data.ids.join(", "),
            Message: data.body,
            State: job.state,
            Detail: job.detail,
          };
        }),
      ),
      "history.xlsx",
    );
  }
  if (kind === "backup") {
    const students = await listStudents();
    return fileResponse(
      await workbookBuffer(
        [...IMPORT_HEADERS],
        students.map((student) => ({ ...student })),
      ),
      "fos-student-backup.xlsx",
    );
  }
  if (kind === "wa-diagnostics") {
    const report = await collectDiagnostics();
    return new Response(JSON.stringify(report, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": 'attachment; filename="schoolnotify-whatsapp-diagnostics.json"',
        "cache-control": "private, no-store",
      },
    });
  }
  if (kind === "full-backup") {
    const backup = await exportBackup();
    return new Response(JSON.stringify(backup, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": 'attachment; filename="schoolnotify-backup.json"',
        "cache-control": "private, no-store",
      },
    });
  }
  return fail("Unknown download.", 404);
}
