import { requireViewer, json } from "@/lib/auth";
import { readSettings } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const settings = await readSettings();
  if (settings.whatsappConfigured) {
    return json({
      status: "Official API ready",
      detail: "Cloud API credentials are present. Messages are marked accepted only after Meta returns a message ID.",
    });
  }
  return json({
    status: "Not configured",
    detail: "WhatsApp sending is not configured. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in App Secrets.",
  });
}
