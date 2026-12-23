import { sql } from "./db";
import { readLanPolicy, writeLanPolicy, type LanPolicy } from "./lan-policy";
import { readRemoteConfig, writeRemoteConfig, type RemoteAccessConfig } from "./remote-access";
import { listAttendance, listJobs, listStudents, listTemplates } from "./school";

export type SchoolBackup = {
  format: "schoolnotify-backup-v1";
  exportedAt: string;
  students: unknown[];
  attendance: { day: string; id: string; status: string }[];
  templates: unknown[];
  settings: Record<string, unknown>;
  jobs: { id: string; data: string; state: string; due: string; dedupe: string; detail: string }[];
  lanPolicy?: LanPolicy;
  remoteAccess?: Omit<RemoteAccessConfig, never>;
};

export async function exportBackup(): Promise<SchoolBackup> {
  const settingsRows = await sql<{ k: string; v: string }>("select k, v from settings");
  const settings: Record<string, unknown> = {};
  for (const row of settingsRows) settings[row.k] = JSON.parse(row.v);
  return {
    format: "schoolnotify-backup-v1",
    exportedAt: new Date().toISOString(),
    students: await listStudents(),
    attendance: await listAttendance(),
    templates: await listTemplates(),
    settings,
    jobs: await sql("select id, data, state, due, dedupe, detail from jobs order by due"),
    lanPolicy: readLanPolicy(),
    remoteAccess: readRemoteConfig(),
  };
}

export async function restoreBackup(input: unknown): Promise<{ students: number; attendance: number; jobs: number }> {
  if (!input || typeof input !== "object") throw new Error("Backup file is not valid.");
  const backup = input as Partial<SchoolBackup>;
  if (backup.format !== "schoolnotify-backup-v1") throw new Error("This file is not a SchoolNotify backup.");
  if (!Array.isArray(backup.students) || !Array.isArray(backup.attendance) || !Array.isArray(backup.templates) || !Array.isArray(backup.jobs)) {
    throw new Error("Backup is missing students, attendance, templates, or message history.");
  }

  await sql("delete from jobs");
  await sql("delete from attendance");
  await sql("delete from students");
  await sql("delete from templates");

  for (const student of backup.students) {
    const row = student as { "Student ID"?: string };
    if (!row["Student ID"]) throw new Error("Backup contains a student without an ID.");
    await sql("insert into students (id, data) values ($1, $2)", [row["Student ID"], JSON.stringify(student)]);
  }
  for (const item of backup.attendance) {
    await sql("insert into attendance (day, id, status) values ($1, $2, $3)", [item.day, item.id, item.status]);
  }
  for (const template of backup.templates) {
    const row = template as { name?: string };
    if (!row.name) throw new Error("Backup contains a template without a name.");
    await sql("insert into templates (id, data) values ($1, $2)", [row.name, JSON.stringify(template)]);
  }
  if (backup.settings && typeof backup.settings === "object") {
    for (const [key, value] of Object.entries(backup.settings)) {
      if (["token", "accessToken", "WHATSAPP_ACCESS_TOKEN"].includes(key)) continue;
      await sql(
        `insert into settings (k, v) values ($1, $2)
         on conflict (k) do update set v = excluded.v`,
        [key, JSON.stringify(value)],
      );
    }
  }
  for (const job of backup.jobs) {
    const unsafe = job.state === "Queued" || job.state === "Sending";
    await sql(
      `insert into jobs (id, data, state, due, dedupe, detail)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        job.id,
        job.data,
        unsafe ? "Pending" : job.state,
        job.due,
        job.dedupe || job.id,
        unsafe ? "Restored without sending. Verify before sending again." : job.detail,
      ],
    );
  }
  if (backup.lanPolicy && typeof backup.lanPolicy === "object") writeLanPolicy(backup.lanPolicy);
  if (backup.remoteAccess && typeof backup.remoteAccess === "object") {
    writeRemoteConfig({ ...backup.remoteAccess, enabled: false });
  }
  return { students: backup.students.length, attendance: backup.attendance.length, jobs: backup.jobs.length };
}
