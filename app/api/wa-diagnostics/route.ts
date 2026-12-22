import { requireViewer, json, fail } from "@/lib/auth";
import { collectDiagnostics } from "@/lib/wa-diagnostics";
import { getBridge } from "@/lib/wa-bridge";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  return json(await collectDiagnostics());
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    await getBridge().start();
    return json(await collectDiagnostics());
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not run WhatsApp diagnostics.");
  }
}
