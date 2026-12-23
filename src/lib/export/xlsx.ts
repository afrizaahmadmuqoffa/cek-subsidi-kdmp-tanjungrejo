import ExcelJS from "exceljs";
import { EXPORT_COLUMNS, type ExportRow } from "./columns";

export async function buildXlsx(rows: ExportRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Cek Subsidi KDMP";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Laporan Penyaluran", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = EXPORT_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  for (const row of rows) sheet.addRow(row);

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: "middle" };
  headerRow.height = 22;

  const columnNumber = (key: string) => EXPORT_COLUMNS.findIndex((col) => col.key === key) + 1;
  sheet.getColumn(columnNumber("nik")).numFmt = "@";
  sheet.getColumn(columnNumber("jumlah")).numFmt = "0";
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: EXPORT_COLUMNS.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}
