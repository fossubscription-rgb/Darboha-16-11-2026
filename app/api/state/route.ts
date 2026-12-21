import { requireViewer, json } from "@/lib/auth";
import { listAttendance, listJobs, listStudents, listTemplates, processDueJobs, readSettings } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await processDueJobs();
  const settings = await readSettings();
  return json({
    students: await listStudents(),
    templates: await listTemplates(),
    attendance: await listAttendance(),
    jobs: await listJobs(),
    settings,
    viewer: { name: viewer.name, simulated: viewer.simulated },
  });
}
