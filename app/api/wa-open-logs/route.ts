import { requireViewer, json, fail } from "@/lib/auth";
import { openLogFolder } from "@/lib/wa-diagnostics";
import { localMode } from "@/lib/local-paths";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  if (!localMode() && !process.env.SCHOOLNOTIFY_DATA_DIR) return fail("The log folder can be opened only on the local SchoolNotify computer.");
  try {
    return json(openLogFolder());
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not open the log folder.");
  }
}
