import { requireViewer, json, fail } from "@/lib/auth";
import { getBridge, restoreLinkedSession, savedLinkedSession } from "@/lib/wa-bridge";
import { readSettings } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const bridge = getBridge();
    await bridge.restartHelper();
    const settings = await readSettings();
    if (savedLinkedSession()) await restoreLinkedSession(settings);
    return json(bridge.state);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not restart the WhatsApp helper.");
  }
}
