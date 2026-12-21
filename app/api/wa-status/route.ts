import { requireViewer, json } from "@/lib/auth";
import { readSettings } from "@/lib/school";
import { getBridge, restoreLinkedSession } from "@/lib/wa-bridge";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const settings = await readSettings();
  await restoreLinkedSession(settings);
  const linked = getBridge().state;
  return json({
    ...linked,
    transport: settings.transport,
    apiReady: Boolean(settings.whatsappConfigured),
  });
}
