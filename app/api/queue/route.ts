import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { queueJobs } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const count = await queueJobs((await readJson(request)) as Parameters<typeof queueJobs>[0]);
    return json({ count });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not queue messages.");
  }
}
