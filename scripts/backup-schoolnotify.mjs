import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.resolve(process.env.SCHOOLNOTIFY_DATA_DIR || path.join(root, ".schoolnotify-data"));
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outFile = path.resolve(process.argv[2] || path.join(dataDir, "backups", `schoolnotify-backup-${stamp}.json`));

const db = new PGlite(path.join(dataDir, "pglite"));
const students = (await db.query("select data from students order by id")).rows.map((row) => JSON.parse(row.data));
const attendance = (await db.query("select day, id, status from attendance order by day, id")).rows;
const templates = (await db.query("select data from templates order by id")).rows.map((row) => JSON.parse(row.data));
const settingsRows = (await db.query("select k, v from settings")).rows;
const settings = {};
for (const row of settingsRows) settings[row.k] = JSON.parse(row.v);
const jobs = (await db.query("select id, data, state, due, dedupe, detail from jobs order by due")).rows;
await db.close();

mkdirSync(path.dirname(outFile), { recursive: true });
writeFileSync(
  outFile,
  JSON.stringify(
    {
      format: "schoolnotify-backup-v1",
      exportedAt: new Date().toISOString(),
      students,
      attendance,
      templates,
      settings,
      jobs,
    },
    null,
    2,
  ),
);
console.log(`Backup saved to ${outFile}`);
console.log("No WhatsApp messages were sent.");
