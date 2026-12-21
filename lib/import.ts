import ExcelJS from "exceljs";
import { normalizePhone } from "./phone";

export const IMPORT_HEADERS = [
  "Student ID",
  "Student Name",
  "Grade",
  "Section",
  "Parent Name",
  "Phone 1",
  "Phone 2",
] as const;

export type StudentInput = {
  studentId: string;
  studentName: string;
  grade: string;
  section: string;
  parentName: string;
  phone1: string;
  phone2: string;
};

export type PreviewRow = StudentInput & {
  row: number;
  errors: string[];
};

const ALIASES: Record<keyof StudentInput, string[]> = {
  studentId: ["student id", "studentid", "id", "student_id"],
  studentName: ["student name", "studentname", "name", "student_name"],
  grade: ["grade", "class"],
  section: ["section", "class section"],
  parentName: ["parent name", "parent", "parent_name", "guardian name"],
  phone1: [
    "phone 1",
    "phone1",
    "parent whatsapp",
    "parent whatsapp number",
    "whatsapp",
    "whatsapp number",
    "phone",
  ],
  phone2: ["phone 2", "phone2", "second phone", "alternate phone"],
};

function headerKey(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue);
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("").trim();
    }
  }
  return String(value).trim();
}

function mapHeaders(headers: string[]): Partial<Record<keyof StudentInput, number>> {
  const mapped: Partial<Record<keyof StudentInput, number>> = {};
  headers.forEach((header, index) => {
    const key = headerKey(header);
    (Object.keys(ALIASES) as (keyof StudentInput)[]).forEach((field) => {
      if (mapped[field] == null && ALIASES[field].includes(key)) mapped[field] = index;
    });
  });
  return mapped;
}

export function validateStudent(input: StudentInput, row: number, seen: Set<string>): PreviewRow {
  const errors: string[] = [];
  const studentId = input.studentId.trim();
  const studentName = input.studentName.trim();
  if (!studentId) errors.push("Student ID is required.");
  if (!studentName) errors.push("Student name is required.");
  if (studentId && seen.has(studentId)) errors.push("Duplicate student ID in this file.");
  if (studentId) seen.add(studentId);

  const phone1Raw = input.phone1.trim();
  const phone2Raw = input.phone2.trim();
  const phone1 = phone1Raw ? normalizePhone(phone1Raw) : "";
  const phone2 = phone2Raw ? normalizePhone(phone2Raw) : "";
  if (phone1Raw && !phone1) errors.push("Phone 1 / parent WhatsApp number is invalid.");
  if (phone2Raw && !phone2) errors.push("Phone 2 is invalid.");

  return {
    row,
    studentId,
    studentName,
    grade: input.grade.trim(),
    section: input.section.trim(),
    parentName: input.parentName.trim(),
    phone1,
    phone2,
    errors,
  };
}

function rowsFromMatrix(matrix: string[][]): PreviewRow[] {
  if (matrix.length === 0) throw new Error("The file is empty.");
  const mapped = mapHeaders(matrix[0]);
  if (mapped.studentId == null || mapped.studentName == null) {
    throw new Error(
      "The file needs Student ID and Student Name columns. The SchoolNotify layout is also accepted: Student ID, Student Name, Grade, Section, Parent Name, Phone 1, Phone 2.",
    );
  }
  const seen = new Set<string>();
  const rows: PreviewRow[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const line = matrix[i];
    if (!line.some((cell) => cell.trim())) continue;
    const pick = (field: keyof StudentInput) => {
      const index = mapped[field];
      return index == null ? "" : line[index] ?? "";
    };
    rows.push(
      validateStudent(
        {
          studentId: pick("studentId"),
          studentName: pick("studentName"),
          grade: pick("grade"),
          section: pick("section"),
          parentName: pick("parentName"),
          phone1: pick("phone1"),
          phone2: pick("phone2"),
        },
        i + 1,
        seen,
      ),
    );
    if (rows.length > 5000) throw new Error("Import is limited to 5,000 students.");
  }
  if (rows.length === 0) throw new Error("No student rows were found.");
  return rows;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (char === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

export async function parseStudentFile(filename: string, buffer: Buffer): Promise<PreviewRow[]> {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv")) {
    return rowsFromMatrix(parseCsv(buffer.toString("utf8")));
  }
  if (!lower.endsWith(".xlsx") && !lower.endsWith(".xls")) {
    throw new Error("Upload an Excel (.xlsx) or CSV file.");
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("The workbook has no sheet.");
  const matrix: string[][] = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      values[col - 1] = cellText(cell.value);
    });
    matrix.push(values.map((value) => value ?? ""));
  });
  return rowsFromMatrix(matrix);
}

export async function workbookBuffer(headers: string[], records: Record<string, string>[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Report");
  sheet.addRow(headers);
  for (const record of records) {
    sheet.addRow(headers.map((header) => record[header] ?? ""));
  }
  sheet.columns = headers.map((header) => ({ width: Math.min(42, Math.max(16, header.length + 4)) }));
  const bytes = await workbook.xlsx.writeBuffer();
  return Buffer.from(bytes);
}
