import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { phone, writeSetting } from "@/lib/school";
import { getBridge } from "@/lib/wa-bridge";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request)) as { method?: string; number?: string; remember?: boolean; reconnect?: boolean };
    const method = body.method === "phone" ? "phone" : "qr";
    const number = phone(body.number);
    if (method === "phone" && !number) return fail("Enter a valid Omani mobile number, with or without +968.");
    await writeSetting("transport", "linked");
    await writeSetting("waRemember", body.remember !== false);
    await writeSetting("waReconnect", body.reconnect !== false);
    const result = await getBridge().call("connect", {
      method,
      number,
      remember: body.remember !== false,
      reconnect: body.reconnect !== false,
    });
    return json({ ...(result as object), number });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not start WhatsApp linking.");
  }
}
