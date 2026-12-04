import * as XLSX from "xlsx";
import { escapeCsvCell, sanitizeSpreadsheetCell } from "@/lib/utils";

export function buildCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headerLine, ...dataLines].join("\r\n");
}

export function buildXlsxBuffer(
  sheetName: string,
  headers: string[],
  rows: unknown[][]
): Buffer {
  const safeRows = [
    headers.map(sanitizeSpreadsheetCell),
    ...rows.map((row) => row.map(sanitizeSpreadsheetCell)),
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(safeRows);
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function buildIcsCalendar(
  events: Array<{
    uid: string;
    title: string;
    description?: string;
    start: Date;
    durationMin: number;
  }>
): string {
  const formatIcsDate = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//QuizApp//Study Planner//EN",
  ];

  for (const ev of events) {
    const end = new Date(ev.start.getTime() + ev.durationMin * 60 * 1000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}@quizapp.local`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(ev.start)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:${ev.title.replace(/\r?\n/g, " ")}`,
      ...(ev.description ? [`DESCRIPTION:${ev.description.replace(/\r?\n/g, "\\n")}`] : []),
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
