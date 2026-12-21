import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { buildRecipients } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    return json(await buildRecipients((await readJson(request)) as Parameters<typeof buildRecipients>[0]));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not preview recipients.");
  }
}
