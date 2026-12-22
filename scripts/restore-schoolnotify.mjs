import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.resolve(process.env.SCHOOLNOTIFY_DATA_DIR || path.join(root, ".schoolnotify-data"));
const file = path.resolve(process.argv[2] || "");
const confirm = process.argv.includes("--confirm");

if (!file || !existsSync(file)) {
  console.error("Usage: node scripts/restore-schoolnotify.mjs <schoolnotify-backup.json> --confirm");
  process.exit(1);
}
if (!confirm) {
  console.error("Add --confirm to restore. Restore never sends WhatsApp messages.");
  process.exit(1);
}

const backup = JSON.parse(readFileSync(file, "utf8"));
if (backup.format !== "schoolnotify-backup-v1") throw new Error("This file is not a SchoolNotify backup.");

const db = new PGlite(path.join(dataDir, "pglite"));
await db.query("delete from jobs");
await db.query("delete from attendance");
await db.query("delete from students");
await db.query("delete from templates");

for (const student of backup.students || []) {
  if (!student["Student ID"]) throw new Error("Backup contains a student without an ID.");
  await db.query("insert into students (id, data) values ($1, $2)", [student["Student ID"], JSON.stringify(student)]);
}
for (const item of backup.attendance || []) {
  await db.query("insert into attendance (day, id, status) values ($1, $2, $3)", [item.day, item.id, item.status]);
}
for (const template of backup.templates || []) {
  if (!template.name) continue;
  await db.query("insert into templates (id, data) values ($1, $2)", [template.name, JSON.stringify(template)]);
}
for (const [key, value] of Object.entries(backup.settings || {})) {
  if (["token", "accessToken", "WHATSAPP_ACCESS_TOKEN"].includes(key)) continue;
  await db.query(
    `insert into settings (k, v) values ($1, $2) on conflict (k) do update set v = excluded.v`,
    [key, JSON.stringify(value)],
  );
}
for (const job of backup.jobs || []) {
  const unsafe = job.state === "Queued" || job.state === "Sending";
  await db.query(
    `insert into jobs (id, data, state, due, dedupe, detail) values ($1, $2, $3, $4, $5, $6)`,
    [
      job.id || randomUUID(),
      job.data,
      unsafe ? "Pending" : job.state,
      job.due,
      job.dedupe || job.id || randomUUID(),
      unsafe ? "Restored without sending. Verify before sending again." : job.detail || "",
    ],
  );
}
await db.close();
console.log(`Restore finished. Students: ${(backup.students || []).length}. Attendance: ${(backup.attendance || []).length}. History: ${(backup.jobs || []).length}.`);
console.log("No WhatsApp messages were sent.");
