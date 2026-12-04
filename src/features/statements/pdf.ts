import { Buffer } from "buffer";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export interface StatementData {
  buildingName: string;
  period: string;
  expected: number;
  collected: number;
  arrears: number;
  units: Array<{
    label: string;
    tenantName: string;
    rentAmount: number;
    balance: number;
    status: "paid" | "partial" | "unpaid" | "vacant";
  }>;
  water: {
    method: string;
    totalAmount: number;
    perUnit: number;
    entries: Array<{ label: string; amount: number }>;
  };
}

export async function generateStatementPdf(data: StatementData): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage();
  const { height } = page.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 40;
  let y = height - margin;

  const _formatKES = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

  // Title
  page.drawText(`${data.buildingName} — Monthly Statement`, {
    x: margin,
    y,
    size: 18,
    font: boldFont,
    color: rgb(0.1, 0.1, 0.1),
  });
  y -= 24;

  // Period
  const periodLabel = new Date(data.period).toLocaleDateString("en-KE", {
    month: "long",
    year: "numeric",
  });
  page.drawText(`Period: ${periodLabel}`, {
    x: margin,
    y,
    size: 12,
    font,
    color: rgb(0.3, 0.3, 0.3),
  });
  y -= 30;

  // Summary
  page.drawText("Summary", { x: margin, y, size: 14, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
  y -= 20;
  const summary = [
    ["Expected", `KES ${data.expected.toLocaleString("en-KE")}`],
    ["Collected", `KES ${data.collected.toLocaleString("en-KE")}`],
    ["Arrears", `KES ${data.arrears.toLocaleString("en-KE")}`],
  ];
  for (const [label, value] of summary) {
    page.drawText(`${label}: ${value}`, {
      x: margin,
      y,
      size: 12,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });
    y -= 18;
  }
  y -= 10;

  // Water charges
  if (data.water.totalAmount > 0) {
    page.drawText("Water Charges", {
      x: margin,
      y,
      size: 14,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= 20;
    page.drawText(`Method: ${data.water.method}`, {
      x: margin,
      y,
      size: 11,
      font,
      color: rgb(0.3, 0.3, 0.3),
    });
    y -= 16;
    page.drawText(`Total: KES ${data.water.totalAmount.toLocaleString("en-KE")}`, {
      x: margin,
      y,
      size: 11,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });
    y -= 16;
    page.drawText(`Per unit: KES ${data.water.perUnit.toLocaleString("en-KE")}`, {
      x: margin,
      y,
      size: 11,
      font,
      color: rgb(0.3, 0.3, 0.3),
    });
    y -= 16;
    for (const entry of data.water.entries) {
      page.drawText(`${entry.label}: KES ${entry.amount.toLocaleString("en-KE")}`, {
        x: margin + 20,
        y,
        size: 10,
        font,
        color: rgb(0.3, 0.3, 0.3),
      });
      y -= 14;
    }
    y -= 10;
  }

  // Units table
  page.drawText("Units", { x: margin, y, size: 14, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
  y -= 20;

  const headers = ["Unit", "Tenant", "Rent", "Balance", "Status"];
  const colWidths = [60, 120, 80, 80, 70];
  let x = margin;

  for (let i = 0; i < headers.length; i++) {
    page.drawText(headers[i], { x, y, size: 10, font: boldFont, color: rgb(0.2, 0.2, 0.2) });
    x += colWidths[i];
  }
  y -= 16;

  for (const unit of data.units) {
    x = margin;
    const row = [
      unit.label,
      unit.tenantName,
      `KES ${unit.rentAmount.toLocaleString("en-KE")}`,
      `KES ${unit.balance.toLocaleString("en-KE")}`,
      unit.status,
    ];
    for (let i = 0; i < row.length; i++) {
      const color = i === 4 && unit.status === "unpaid" ? rgb(0.8, 0.2, 0.2) : rgb(0.2, 0.2, 0.2);
      page.drawText(row[i], { x, y, size: 10, font, color });
      x += colWidths[i];
    }
    y -= 16;
    if (y < margin + 40) break;
  }

  // Footer
  page.drawText(`Generated on ${new Date().toLocaleDateString("en-KE")}`, {
    x: margin,
    y: margin - 10,
    size: 8,
    font,
    color: rgb(0.5, 0.5, 0.5),
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
