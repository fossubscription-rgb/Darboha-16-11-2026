import { randomUUID } from "node:crypto";
import { requireViewer, json, fail, readJson } from "@/lib/auth";
import { sql } from "@/lib/db";
import { FIELDS, listTemplates, phone, processDueJobs, readSettings, renderBody, requireReadyTransport } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const body = (await readJson(request)) as { template?: string };
    const settings = await readSettings();
    const number = phone(settings.testPhone);
    const template = (await listTemplates()).find((item) => item.name === body.template);
    if (!number || !template) return fail("Set a test phone and template");
    const ready = await requireReadyTransport();
    if (ready.transport === "api" && (!template.meta || template.approvedBody !== template.body)) {
      return fail("Map approved template first");
    }
    const day = new Date().toISOString().slice(0, 10);
    const values = { ...Object.fromEntries(FIELDS.map((field) => [field, "Test"])), Date: day, Status: "Test" };
    const job = {
      phone: number,
      values,
      ids: ["TEST"],
      body: renderBody(template.body, values),
      template,
      day,
      dedupe: randomUUID(),
      transport: ready.transport,
      account: ready.account,
    };
    const id = randomUUID();
    await sql("insert into jobs (id, data, state, due, dedupe, detail) values ($1, $2, 'Queued', $3, $4, '')", [
      id,
      JSON.stringify(job),
      new Date().toISOString().slice(0, 16),
      job.dedupe,
    ]);
    await processDueJobs();
    const rows = await sql<{ state: string; detail: string }>("select state, detail from jobs where id = $1", [id]);
    return json({ ok: true, state: rows[0]?.state || "Queued", detail: rows[0]?.detail || "" });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not queue the test message.");
  }
}
