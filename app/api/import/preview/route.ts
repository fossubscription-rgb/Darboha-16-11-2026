import { requireViewer, json, fail } from "@/lib/auth";
import { parseStudentFile } from "@/lib/import";
import ExcelJS from "exceljs";

export const dynamic = "force-dynamic";

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (typeof value === "object" && "text" in value && typeof value.text === "string") return value.text.trim();
  if (typeof value === "object" && "result" in value) return cellText(value.result as ExcelJS.CellValue);
  return String(value).trim();
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    const form = await request.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") || "students");
    if (!(file instanceof File)) return fail("Choose an Excel or CSV file.");
    if (file.size > 8_000_000) return fail("File is too large.");
    const buffer = Buffer.from(await file.arrayBuffer());
    if (kind === "attendance") {
      if (file.name.toLowerCase().endsWith(".csv")) {
        return fail("Attendance import expects an Excel file, matching SchoolNotify V1.3.");
      }
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
      const sheet = workbook.worksheets[0];
      if (!sheet) return fail("The workbook has no sheet.");
      const matrix: string[][] = [];
      sheet.eachRow((row) => {
        const values: string[] = [];
        row.eachCell({ includeEmpty: true }, (cell, col) => {
          values[col - 1] = cellText(cell.value);
        });
        matrix.push(values);
      });
      const headers = (matrix[0] || []).map((value) => value.trim());
      const idIndex = headers.findIndex((header) => header.toLowerCase() === "student id");
      const statusIndex = headers.findIndex((header) => header.toLowerCase() === "status");
      if (idIndex < 0) return fail("Attendance file needs a Student ID column.");
      const rows = matrix
        .slice(1)
        .filter((line) => line.some(Boolean))
        .map((line, index) => ({
          row: index + 2,
          studentId: line[idIndex] || "",
          status: (statusIndex >= 0 ? line[statusIndex] : "Absent") || "Absent",
          errors: [] as string[],
        }));
      return json({ kind, filename: file.name, rows, valid: rows.length, invalid: 0 });
    }
    const rows = await parseStudentFile(file.name || "upload.xlsx", buffer);
    return json({
      kind: "students",
      filename: file.name,
      valid: rows.filter((row) => row.errors.length === 0).length,
      invalid: rows.filter((row) => row.errors.length > 0).length,
      rows,
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not read the file.");
  }
}
