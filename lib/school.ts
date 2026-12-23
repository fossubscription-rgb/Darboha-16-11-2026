import { createHash, randomUUID } from "node:crypto";
import { sql } from "./db";
import { normalizePhone } from "./phone";
import { getBridge, restoreLinkedSession } from "./wa-bridge";

export const FIELDS = ["Student ID", "Student Name", "Grade", "Section", "Parent Name", "Phone 1", "Phone 2"] as const;

export type Student = Record<(typeof FIELDS)[number], string>;

export type Template = {
  name: string;
  body: string;
  meta: string;
  language: string;
  fields: string[];
  approvedBody: string;
};

export type JobData = {
  phone: string;
  values: Record<string, string>;
  ids: string[];
  body: string;
  template: Template;
  day: string;
  dedupe: string;
  transport: string;
  account?: string;
};

export function phone(value: unknown): string {
  return normalizePhone(value);
}

export function normalizeStudent(input: Record<string, unknown>): Student {
  const row = Object.fromEntries(FIELDS.map((field) => [field, String(input[field] ?? "").trim()])) as Student;
  if (!row["Student ID"] || !row["Student Name"]) throw new Error("Student ID and name are required");
  for (const key of ["Phone 1", "Phone 2"] as const) {
    if (row[key] && !phone(row[key])) throw new Error(`Invalid ${key} for ${row["Student ID"]}`);
    row[key] = phone(row[key]);
  }
  return row;
}

export async function readSettings(): Promise<Record<string, unknown>> {
  const rows = await sql<{ k: string; v: string }>("select k, v from settings");
  const settings: Record<string, unknown> = {};
  for (const row of rows) settings[row.k] = JSON.parse(row.v);
  settings.tokenConfigured = Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim());
  settings.phoneIdConfigured = Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
  settings.whatsappConfigured = Boolean(settings.tokenConfigured && settings.phoneIdConfigured);
  if (settings.transport !== "linked" && settings.transport !== "api") settings.transport = "linked";
  if (settings.waRemember === undefined) settings.waRemember = true;
  if (settings.waReconnect === undefined) settings.waReconnect = true;
  if (!settings.school) settings.school = "Finland Oman School";
  if (!settings.apiVersion) settings.apiVersion = "v23.0";
  return settings;
}

export async function writeSetting(key: string, value: unknown): Promise<void> {
  await sql(
    `insert into settings (k, v) values ($1, $2)
     on conflict (k) do update set v = excluded.v`,
    [key, JSON.stringify(value)],
  );
}

export async function listStudents(): Promise<Student[]> {
  const rows = await sql<{ data: string }>("select data from students order by id");
  return rows.map((row) => JSON.parse(row.data) as Student);
}

export async function listTemplates(): Promise<Template[]> {
  const rows = await sql<{ data: string }>("select data from templates order by id");
  return rows.map((row) => JSON.parse(row.data) as Template);
}

export async function listAttendance(): Promise<{ day: string; id: string; status: string }[]> {
  return sql("select day, id, status from attendance order by day, id");
}

export async function listJobs(): Promise<{ id: string; data: string; state: string; due: string; detail: string }[]> {
  return sql("select id, data, state, due, detail from jobs order by due desc");
}

export function renderBody(body: string, values: Record<string, string>): string {
  return body.replace(/\{([^}]+)\}/g, (match, key: string) => values[key] ?? match);
}

export async function buildRecipients(audience: {
  day: string;
  template: string;
  mode?: string;
  grade?: string;
  status?: string;
  ids?: string[];
  both?: boolean;
  siblings?: boolean;
}): Promise<{
  recipients: (JobData & { duplicate: boolean })[];
  excluded: { id: string; reason: string }[];
}> {
  const students = await listStudents();
  const templates = await listTemplates();
  const template = templates.find((item) => item.name === audience.template);
  if (!template) throw new Error("Template not found");
  const attendance = await sql<{ id: string; status: string }>("select id, status from attendance where day = $1", [
    audience.day,
  ]);
  const att = new Map(attendance.map((row) => [row.id, row.status]));
  const mode = audience.mode || "attendance";
  const ids = new Set(audience.ids || []);
  const out: JobData[] = [];
  const excluded: { id: string; reason: string }[] = [];

  for (const student of students) {
    const sid = student["Student ID"];
    const status = att.get(sid) || "";
    if (mode === "attendance" && (!status || (audience.status && status !== audience.status))) continue;
    if (mode === "grade" && student.Grade !== audience.grade) continue;
    if (mode === "individual" && !ids.has(sid)) continue;
    if (!["attendance", "grade", "individual", "all"].includes(mode)) throw new Error("Invalid audience");
    const numbers = audience.both
      ? [...new Set([phone(student["Phone 1"]), phone(student["Phone 2"])].filter(Boolean))]
      : [phone(student["Phone 1"]) || phone(student["Phone 2"])].filter(Boolean);
    if (!numbers.length) {
      excluded.push({ id: sid, reason: "No valid phone" });
      continue;
    }
    for (const number of numbers) {
      out.push({
        phone: number,
        values: { ...student, Date: audience.day, Status: status || audience.status || "Announcement" },
        ids: [sid],
        body: "",
        template,
        day: audience.day,
        dedupe: "",
        transport: "api",
      });
    }
  }

  let recipients = out;
  if (audience.siblings) {
    const grouped = new Map<string, JobData>();
    for (const item of out) {
      const key = `${item.phone}|${item.values.Status}`;
      const existing = grouped.get(key);
      if (!existing) grouped.set(key, item);
      else {
        existing.ids.push(...item.ids);
        for (const field of ["Student Name", "Student ID", "Grade", "Section"]) {
          if (!existing.values[field].split(", ").includes(item.values[field])) {
            existing.values[field] += `, ${item.values[field]}`;
          }
        }
      }
    }
    recipients = [...grouped.values()];
  }

  const jobs = await sql<{ dedupe: string; state: string }>("select dedupe, state from jobs");
  const seen = new Set(jobs.filter((job) => job.state !== "Failed" && job.state !== "Canceled").map((job) => job.dedupe));
  return {
    excluded,
    recipients: recipients.map((item) => {
      const body = renderBody(template.body, item.values);
      const dedupe = createHash("sha256")
        .update(JSON.stringify([audience.day, item.phone, template.name, [...item.ids].sort(), item.values.Status]))
        .digest("hex");
      return { ...item, body, dedupe, duplicate: seen.has(dedupe) };
    }),
  };
}

export async function sendOfficial(job: JobData): Promise<{ state: string; detail: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "";
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";
  const settings = await readSettings();
  const version = String(settings.apiVersion || "v23.0");
  if (!token || !phoneId) {
    return { state: "Pending", detail: "WhatsApp sending is not configured. Add the Cloud API access token and phone number ID." };
  }
  if (!/^v\d+\.\d+$/.test(version)) {
    return { state: "Failed", detail: "Graph API version must look like v23.0." };
  }
  return sendOfficialRequest(job, token, phoneId, version);
}

async function sendOfficialRequest(job: JobData, token: string, phoneId: string, version: string): Promise<{ state: string; detail: string }> {
  const template = job.template;
  if (!template.meta || template.approvedBody !== template.body) {
    return { state: "Failed", detail: "Map the exact approved Meta template text before sending." };
  }
  const fields = template.fields?.length ? template.fields : [...template.body.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
  const payload = {
    messaging_product: "whatsapp",
    to: job.phone,
    type: "template",
    template: {
      name: template.meta,
      language: { code: template.language || "en" },
      components: fields.length
        ? [{ type: "body", parameters: fields.map((field) => ({ type: "text", text: String(job.values[field] || "-") })) }]
        : undefined,
    },
  };
  try {
    const response = await fetch(`https://graph.facebook.com/${version}/${encodeURIComponent(phoneId)}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json().catch(() => ({}))) as { messages?: { id?: string }[]; error?: { message?: string } };
    const id = data.messages?.[0]?.id;
    if (response.ok && id) return { state: "Accepted by API", detail: id };
    return { state: "Failed", detail: (data.error?.message || `WhatsApp API returned HTTP ${response.status}`).slice(0, 400) };
  } catch {
    return { state: "Failed", detail: "The WhatsApp Cloud API could not be reached." };
  }
}

export async function sendLinked(job: JobData): Promise<{ state: string; detail: string }> {
  try {
    const result = (await getBridge().call("send", {
      phone: job.phone,
      body: job.body,
      account: job.account || "",
    })) as { id?: string };
    if (!result?.id) return { state: "Failed", detail: "WhatsApp did not return a message ID." };
    return { state: "Submitted via linked device", detail: result.id };
  } catch (error) {
    return { state: "Failed", detail: (error instanceof Error ? error.message : "WhatsApp send failed.").slice(0, 400) };
  }
}

export async function requireReadyTransport(): Promise<{ transport: "linked" | "api"; account: string }> {
  const settings = await readSettings();
  const transport = settings.transport === "api" ? "api" : "linked";
  if (transport === "linked") {
    await restoreLinkedSession(settings);
    if (getBridge().state.status !== "Connected") {
      throw new Error("WhatsApp is not ready. Open WhatsApp Setup and check the connection.");
    }
    return { transport, account: getBridge().state.phone || "" };
  }
  if (!settings.whatsappConfigured) throw new Error("Configure WhatsApp first");
  return { transport, account: "" };
}

let dueJobs: Promise<void> = Promise.resolve();

export async function processDueJobs(): Promise<void> {
  const run = dueJobs.then(processDueJobsNow, processDueJobsNow);
  dueJobs = run.then(() => undefined, () => undefined);
  return run;
}

async function processDueJobsNow(): Promise<void> {
  const settings = await readSettings();
  await restoreLinkedSession(settings);
  if (process.env.SCHOOLNOTIFY_HOLD_SENDS === "1") return;
  const now = new Date().toISOString().slice(0, 16);
  const due = await sql<{ id: string; data: string }>(
    "select id, data from jobs where state = 'Queued' and due <= $1 order by due limit 50",
    [now],
  );
  for (const row of due) {
    const claimed = await sql<{ id: string }>(
      "update jobs set state = 'Sending' where id = $1 and state = 'Queued' returning id",
      [row.id],
    );
    if (!claimed.length) continue;
    const job = JSON.parse(row.data) as JobData;
    const result = job.transport === "linked" ? await sendLinked(job) : await sendOfficial(job);
    await sql("update jobs set state = $2, detail = $3 where id = $1", [row.id, result.state, result.detail]);
  }
}

export async function queueJobs(
  audience: Parameters<typeof buildRecipients>[0] & { selected?: string[]; due?: string },
): Promise<number> {
  const built = await buildRecipients(audience);
  const selected = new Set(audience.selected || []);
  const recipients = built.recipients.filter((item) => selected.has(item.dedupe) && !item.duplicate);
  const ready = await requireReadyTransport();
  if (ready.transport === "api") {
    for (const item of recipients) {
      if (!item.template.meta || item.template.approvedBody !== item.template.body) {
        throw new Error("Template must be mapped to approved Meta text");
      }
    }
  }
  const due = audience.due || new Date().toISOString().slice(0, 16);
  for (const item of recipients) {
    const job = { ...item, transport: ready.transport, account: ready.account };
    await sql(
      `insert into jobs (id, data, state, due, dedupe, detail)
       values ($1, $2, 'Queued', $3, $4, '')
       on conflict (dedupe) do nothing`,
      [randomUUID(), JSON.stringify(job), due, item.dedupe],
    );
  }
  await processDueJobs();
  return recipients.length;
}
