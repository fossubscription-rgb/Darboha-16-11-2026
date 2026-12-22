import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import ExcelJS from "exceljs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const fromIndex = args.indexOf("--from");
const source = fromIndex >= 0 ? path.resolve(args[fromIndex + 1] || "") : "";
const confirm = args.includes("--confirm");
const dataDir = path.resolve(process.env.SCHOOLNOTIFY_DATA_DIR || path.join(root, ".schoolnotify-data"));

if (!source || !existsSync(source)) {
  console.error("Usage: node scripts/migrate-schoolnotify.mjs --from <folder> --confirm");
  console.error("The folder may contain schoolnotify-backup.json, students.xlsx, attendance.xlsx, history.xlsx, and settings.json.");
  process.exit(1);
}
if (!confirm) {
  console.error("Add --confirm to import. Migration never sends WhatsApp messages.");
  process.exit(1);
}

function cellText(value) {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object" && value && "text" in value) return String(value.text || "").trim();
  return String(value).trim();
}

async function sheetRows(file) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(file);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];
  const matrix = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values = [];
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      values[col - 1] = cellText(cell.value);
    });
    matrix.push(values);
  });
  return matrix;
}

function headerIndex(headers, names) {
  const normalized = headers.map((item) => String(item || "").trim().toLowerCase());
  for (const name of names) {
    const index = normalized.indexOf(name);
    if (index >= 0) return index;
  }
  return -1;
}

mkdirSync(path.join(dataDir, "pglite"), { recursive: true });
mkdirSync(path.join(dataDir, "backups"), { recursive: true });
const db = new PGlite(path.join(dataDir, "pglite"));
await db.exec("create table if not exists schema_migrations (name text primary key)");
const done = new Set((await db.query("select name from schema_migrations")).rows.map((row) => row.name));
for (const file of readdirSync(path.join(root, "migrations")).filter((name) => name.endsWith(".sql")).sort()) {
  if (done.has(file)) continue;
  await db.transaction(async (tx) => {
    await tx.exec(readFileSync(path.join(root, "migrations", file), "utf8"));
    await tx.query("insert into schema_migrations (name) values ($1)", [file]);
  });
}

const backupFile = path.join(source, "schoolnotify-backup.json");
let students = 0;
let attendance = 0;
let jobs = 0;

if (existsSync(backupFile)) {
  const backup = JSON.parse(readFileSync(backupFile, "utf8"));
  if (backup.format !== "schoolnotify-backup-v1") throw new Error("Backup format is not recognized.");
  await db.query("delete from jobs");
  await db.query("delete from attendance");
  await db.query("delete from students");
  await db.query("delete from templates");
  for (const student of backup.students || []) {
    if (!student["Student ID"]) throw new Error("Backup contains a student without an ID.");
    await db.query("insert into students (id, data) values ($1, $2)", [student["Student ID"], JSON.stringify(student)]);
    students += 1;
  }
  for (const item of backup.attendance || []) {
    await db.query("insert into attendance (day, id, status) values ($1, $2, $3)", [item.day, item.id, item.status]);
    attendance += 1;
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
    jobs += 1;
  }
} else {
  const studentFile = ["students.xlsx", "fos-student-backup.xlsx", "students-updated.xlsx"]
    .map((name) => path.join(source, name))
    .find((file) => existsSync(file));
  if (studentFile) {
    const matrix = await sheetRows(studentFile);
    const headers = matrix[0] || [];
    const idAt = headerIndex(headers, ["student id", "studentid", "id"]);
    const nameAt = headerIndex(headers, ["student name", "name"]);
    if (idAt < 0 || nameAt < 0) throw new Error("Student file needs Student ID and Student Name.");
    const gradeAt = headerIndex(headers, ["grade"]);
    const sectionAt = headerIndex(headers, ["section"]);
    const parentAt = headerIndex(headers, ["parent name", "parent"]);
    const phone1At = headerIndex(headers, ["phone 1", "parent whatsapp", "phone"]);
    const phone2At = headerIndex(headers, ["phone 2"]);
    for (const line of matrix.slice(1)) {
      const id = String(line[idAt] || "").trim();
      const name = String(line[nameAt] || "").trim();
      if (!id || !name) continue;
      const student = {
        "Student ID": id,
        "Student Name": name,
        Grade: gradeAt >= 0 ? String(line[gradeAt] || "").trim() : "",
        Section: sectionAt >= 0 ? String(line[sectionAt] || "").trim() : "",
        "Parent Name": parentAt >= 0 ? String(line[parentAt] || "").trim() : "",
        "Phone 1": phone1At >= 0 ? String(line[phone1At] || "").trim() : "",
        "Phone 2": phone2At >= 0 ? String(line[phone2At] || "").trim() : "",
      };
      await db.query(
        `insert into students (id, data) values ($1, $2) on conflict (id) do update set data = excluded.data`,
        [id, JSON.stringify(student)],
      );
      students += 1;
    }
  }
  const attendanceFile = path.join(source, "attendance.xlsx");
  if (existsSync(attendanceFile)) {
    const matrix = await sheetRows(attendanceFile);
    const headers = matrix[0] || [];
    const dayAt = headerIndex(headers, ["date", "day"]);
    const idAt = headerIndex(headers, ["student id", "id"]);
    const statusAt = headerIndex(headers, ["status"]);
    for (const line of matrix.slice(1)) {
      const id = String(line[idAt] || "").trim();
      const status = String(line[statusAt] || "").trim();
      const day = dayAt >= 0 ? String(line[dayAt] || "").trim() : "";
      if (!id || !status || !day) continue;
      await db.query(
        `insert into attendance (day, id, status) values ($1, $2, $3)
         on conflict (day, id) do update set status = excluded.status`,
        [day, id, status],
      );
      attendance += 1;
    }
  }
  const historyFile = path.join(source, "history.xlsx");
  if (existsSync(historyFile)) {
    const matrix = await sheetRows(historyFile);
    const headers = matrix[0] || [];
    const dateAt = headerIndex(headers, ["date"]);
    const phoneAt = headerIndex(headers, ["phone"]);
    const studentsAt = headerIndex(headers, ["students"]);
    const messageAt = headerIndex(headers, ["message"]);
    const stateAt = headerIndex(headers, ["state"]);
    const detailAt = headerIndex(headers, ["detail"]);
    for (const line of matrix.slice(1)) {
      const day = String(line[dateAt] || "").trim();
      const phone = String(line[phoneAt] || "").trim();
      const body = String(line[messageAt] || "").trim();
      if (!day || !phone) continue;
      const state = String(line[stateAt] || "Pending").trim() || "Pending";
      const safeState = state === "Queued" || state === "Sending" ? "Pending" : state;
      const ids = String(line[studentsAt] || "").split(",").map((item) => item.trim()).filter(Boolean);
      const data = { day, phone, ids, body, transport: "linked" };
      const dedupe = createHash("sha256").update(JSON.stringify([day, phone, ids, body, safeState])).digest("hex");
      await db.query(
        `insert into jobs (id, data, state, due, dedupe, detail) values ($1, $2, $3, $4, $5, $6)
         on conflict (dedupe) do nothing`,
        [randomUUID(), JSON.stringify(data), safeState, day, dedupe, String(line[detailAt] || "Imported history. No message was sent.")],
      );
      jobs += 1;
    }
  }
  const settingsFile = path.join(source, "settings.json");
  if (existsSync(settingsFile)) {
    const settings = JSON.parse(readFileSync(settingsFile, "utf8"));
    for (const [key, value] of Object.entries(settings)) {
      if (["token", "accessToken", "WHATSAPP_ACCESS_TOKEN"].includes(key)) continue;
      await db.query(
        `insert into settings (k, v) values ($1, $2) on conflict (k) do update set v = excluded.v`,
        [key, JSON.stringify(value)],
      );
    }
  }
}

await db.close();
console.log(`Migration finished. Students: ${students}. Attendance rows: ${attendance}. History rows: ${jobs}. No WhatsApp messages were sent.`);
