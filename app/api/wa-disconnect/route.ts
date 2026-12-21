import { requireViewer, json, fail } from "@/lib/auth";
import { getBridge } from "@/lib/wa-bridge";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const result = await getBridge().call("disconnect");
    return json(result);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not disconnect WhatsApp.");
  }
}
