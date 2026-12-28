import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportRowsToExcel(
  filename: string,
  sheetName: string,
  rows: Record<string, string | number>[],
): void {
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 30));
  XLSX.writeFile(workbook, safeName);
}

export function exportTableToPdf(options: {
  filename: string;
  title: string;
  subtitle: string;
  schoolName: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  footerNote?: string;
}): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.setTextColor(6, 95, 70);
  doc.text(options.schoolName, 14, 16);

  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(options.title, 14, 24);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(options.subtitle, 14, 30);

  autoTable(doc, {
    startY: 36,
    head: [options.columns],
    body: options.rows,
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  if (options.footerNote) {
    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 60;
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(options.footerNote, 14, Math.min(280, finalY + 10));
  }

  const safeFile = options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`;
  doc.save(safeFile);
}
