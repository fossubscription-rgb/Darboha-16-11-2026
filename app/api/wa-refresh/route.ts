import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { phone } from "@/lib/school";
import { getBridge } from "@/lib/wa-bridge";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request)) as { method?: string; number?: string };
    const method = body.method === "phone" ? "phone" : "qr";
    const number = method === "phone" ? phone(body.number) : "";
    if (method === "phone" && !number) return fail("Enter a valid Omani mobile number, with or without +968.");
    const result = await getBridge().call("connect", { method, number, remember: true, reconnect: true });
    return json({ ...(result as object), number });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not refresh the WhatsApp pairing code.");
  }
}
