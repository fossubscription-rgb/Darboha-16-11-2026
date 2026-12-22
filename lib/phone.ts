export function normalizePhone(value: unknown): string {
  let raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^\d+\.0+$/.test(raw)) raw = raw.replace(/\.0+$/, "");
  if (/e\+/i.test(raw)) {
    const numeric = Number(raw);
    if (Number.isFinite(numeric)) raw = numeric.toFixed(0);
  }
  let digits = raw.replace(/[\s()+-]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0968") && digits.length === 12) digits = digits.slice(1);
  if (digits.startsWith("9680") && digits.length === 12) digits = `968${digits.slice(4)}`;
  if (/^0\d{8}$/.test(digits)) digits = digits.slice(1);
  if (/^\d{8}$/.test(digits)) digits = `968${digits}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : "";
}

export function schoolDay(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Muscat",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatSchoolDate(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  if (!year || !month || !date) return day;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Muscat",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, date, 8)));
}
