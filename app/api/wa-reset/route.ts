import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { getBridge } from "@/lib/wa-bridge";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request)) as { confirm?: boolean };
    if (body.confirm !== true) return fail("Confirm the WhatsApp connection reset first.");
    const result = await getBridge().call("reset");
    return json(result);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not reset the WhatsApp connection.");
  }
}
