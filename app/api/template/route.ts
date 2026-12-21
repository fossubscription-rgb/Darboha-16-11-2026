import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";
import { FIELDS, type Template } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request)) as Partial<Template>;
    const name = String(body.name || "").trim();
    const text = String(body.body || "");
    if (!name || !text) return fail("Name and body required.");
    const fields = [...text.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
    const allowed = [...FIELDS, "Date", "Status"];
    if (fields.some((field) => !allowed.includes(field as (typeof allowed)[number]))) return fail("Unknown message field");
    const template: Template = {
      name,
      body: text,
      meta: String(body.meta || "").trim(),
      language: String(body.language || "en").trim() || "en",
      fields,
      approvedBody: String(body.approvedBody || ""),
    };
    await sql(
      `insert into templates (id, data) values ($1, $2)
       on conflict (id) do update set data = excluded.data`,
      [name, JSON.stringify(template)],
    );
    return json({ ok: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save template.");
  }
}
