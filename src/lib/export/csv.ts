import { EXPORT_COLUMNS, type ExportRow } from "./columns";

function escapeCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safe)) return `"${safe.replaceAll('"', '""')}"`;
  return safe;
}

function nikCell(value: string): string {
  if (!/^\d{16}$/.test(value)) {
    return escapeCell(`'${value}`);
  }
  return `"=""${value}"""`;
}

export function buildCsv(rows: ExportRow[]): string {
  const header = EXPORT_COLUMNS.map((col) => escapeCell(col.header)).join(",");
  const lines = rows.map((row) =>
    EXPORT_COLUMNS.map((col) => {
      const value = row[col.key];
      if (col.key === "nik") return nikCell(String(value));
      if (col.key === "jumlah" && typeof value === "number") return String(value);
      return escapeCell(String(value));
    }).join(","),
  );
  return `\uFEFF${[header, ...lines].join("\r\n")}\r\n`;
}
