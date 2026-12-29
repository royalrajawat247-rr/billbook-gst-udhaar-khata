import { Bill, Language, ShopProfile } from '../types';
import { buildWhatsAppBillMessage, getWhatsAppShareUrl } from './billing';

function toAsciiSafe(input: string): string {
  // Replace rupee sign and non-WinAnsi characters cleanly for Helvetica PDF font
  const normalized = (input || '')
    .replace(/₹/g, 'Rs. ')
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ');
  return normalized.replace(/\s+/g, ' ').trim();
}

function escapePdfText(input: string): string {
  return toAsciiSafe(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function truncateAscii(input: string, maxLen: number): string {
  const clean = toAsciiSafe(input);
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, Math.max(0, maxLen - 3)) + '...';
}

function formatMoneyAscii(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `Rs. ${safe.toFixed(2)}`;
}

/**
 * Pure TypeScript 100% offline PDF 1.4 receipt/invoice snippet generator.
 * Produces a compact, valid single-page PDF document ready to attach on WhatsApp
 * via Web Share API or download locally alongside WhatsApp text sharing.
 */
export function buildBillPdfBytes(
  bill: Bill,
  shop: ShopProfile,
  lang: Language = 'en'
): Uint8Array {
  const pageWidth = 420; // Compact A5-style receipt width (points)
  const marginX = 26;
  const rightX = pageWidth - marginX;
  const itemLinesCount = Math.max(1, Math.min(bill.items.length, 28));
  const estimatedHeight = 290 + itemLinesCount * 15 + (bill.paymentStatus === 'Credit' ? 48 : 0);
  const pageHeight = Math.max(380, estimatedHeight);

  const ops: string[] = [];
  let y = pageHeight - 30;

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    font: 'F1' | 'F2' = 'F1',
    size = 10,
    gray = 0.08
  ) => {
    const safe = escapePdfText(text);
    if (!safe) return;
    ops.push(
      `BT /${font} ${size} Tf ${gray.toFixed(2)} g 1 0 0 1 ${x.toFixed(1)} ${yPos.toFixed(1)} Tm (${safe}) Tj ET`
    );
  };

  const drawRule = (yPos: number, weight = 0.6, gray = 0.72) => {
    ops.push(
      `${gray.toFixed(2)} G ${weight.toFixed(2)} w ${marginX} ${yPos.toFixed(1)} m ${rightX} ${yPos.toFixed(1)} l S`
    );
  };

  // Top Header Band
  const shopName = toAsciiSafe(shop.shopName) || 'BILLBOOK STORE';
  drawText(truncateAscii(shopName.toUpperCase(), 34), marginX, y, 'F2', 14, 0.02);
  drawText('TAX / RECEIPT SUMMARY', rightX - 118, y + 1, 'F2', 9, 0.35);
  y -= 15;

  const metaParts = [
    shop.ownerName ? `Prop: ${shop.ownerName}` : '',
    shop.phone ? `Tel: ${shop.phone}` : '',
    shop.gstin ? `GSTIN: ${shop.gstin}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  if (metaParts) {
    drawText(truncateAscii(metaParts, 64), marginX, y, 'F1', 8.5, 0.3);
    y -= 12;
  }
  if (shop.address) {
    drawText(truncateAscii(shop.address, 64), marginX, y, 'F1', 8.5, 0.35);
    y -= 12;
  }

  drawRule(y, 1.0, 0.15);
  y -= 16;

  // Invoice & Customer Info
  drawText(`Invoice: ${bill.invoiceNumber}`, marginX, y, 'F2', 10, 0.05);
  drawText(`Date: ${bill.date}`, rightX - 88, y, 'F1', 9.5, 0.18);
  y -= 14;

  const custLabel = bill.customerName
    ? `${bill.customerName}${bill.customerPhone ? ` (${bill.customerPhone})` : ''}`
    : lang === 'hi'
    ? 'Cash Customer'
    : 'Cash Customer';
  drawText(`Billed To: ${truncateAscii(custLabel, 38)}`, marginX, y, 'F1', 9.5, 0.12);
  drawText(`Pay: ${bill.paymentStatus}`, rightX - 72, y, 'F2', 9, 0.18);
  y -= 12;

  drawRule(y, 0.6, 0.6);
  y -= 14;

  // Table Headers
  drawText('#', marginX, y, 'F2', 8.5, 0.2);
  drawText('Item Description', marginX + 18, y, 'F2', 8.5, 0.2);
  drawText('Qty', marginX + 205, y, 'F2', 8.5, 0.2);
  drawText('Rate', marginX + 245, y, 'F2', 8.5, 0.2);
  drawText('Amount', rightX - 52, y, 'F2', 8.5, 0.2);
  y -= 8;
  drawRule(y, 0.5, 0.78);
  y -= 13;

  // Items
  const visibleItems = bill.items.slice(0, 28);
  visibleItems.forEach((item, idx) => {
    const disc = item.discountPercent ? ` (-${item.discountPercent}%)` : '';
    const name = truncateAscii(`${item.name}${disc}`, 30);
    drawText(String(idx + 1), marginX, y, 'F1', 8.5, 0.25);
    drawText(name, marginX + 18, y, 'F1', 8.5, 0.08);
    drawText(String(item.qty), marginX + 205, y, 'F1', 8.5, 0.18);
    drawText(item.rate.toFixed(2), marginX + 245, y, 'F1', 8.5, 0.18);
    drawText(item.amount.toFixed(2), rightX - 52, y, 'F2', 8.5, 0.05);
    y -= 15;
  });

  if (bill.items.length > visibleItems.length) {
    drawText(
      `... +${bill.items.length - visibleItems.length} more items`,
      marginX + 18,
      y,
      'F1',
      8,
      0.4
    );
    y -= 13;
  }

  drawRule(y, 0.7, 0.45);
  y -= 15;

  // Totals & Tax Breakdown
  drawText('Subtotal:', marginX + 200, y, 'F1', 9, 0.25);
  drawText(formatMoneyAscii(bill.subtotal), rightX - 80, y, 'F1', 9, 0.1);
  y -= 13;

  if (bill.discountTotal > 0) {
    drawText('Discount:', marginX + 200, y, 'F1', 9, 0.25);
    drawText(`-${formatMoneyAscii(bill.discountTotal)}`, rightX - 80, y, 'F1', 9, 0.1);
    y -= 13;
  }

  if (bill.taxType === 'GST' && bill.taxRate > 0) {
    drawText(`CGST (${bill.taxRate / 2}%):`, marginX + 200, y, 'F1', 9, 0.25);
    drawText(formatMoneyAscii(bill.cgst), rightX - 80, y, 'F1', 9, 0.1);
    y -= 13;
    drawText(`SGST (${bill.taxRate / 2}%):`, marginX + 200, y, 'F1', 9, 0.25);
    drawText(formatMoneyAscii(bill.sgst), rightX - 80, y, 'F1', 9, 0.1);
    y -= 13;
  } else if (bill.taxType === 'IGST' && bill.taxRate > 0) {
    drawText(`IGST (${bill.taxRate}%):`, marginX + 200, y, 'F1', 9, 0.25);
    drawText(formatMoneyAscii(bill.igst), rightX - 80, y, 'F1', 9, 0.1);
    y -= 13;
  }

  drawRule(y + 4, 0.8, 0.2);
  y -= 12;
  drawText('GRAND TOTAL:', marginX + 185, y, 'F2', 11, 0.02);
  drawText(formatMoneyAscii(bill.totalAmount), rightX - 84, y, 'F2', 11, 0.02);
  y -= 16;

  if (bill.paymentStatus === 'Credit') {
    const paidNow = Math.min(bill.totalAmount, Math.max(0, bill.paidAmount || 0));
    const due = Math.max(0, bill.totalAmount - paidNow);
    if (paidNow > 0) {
      drawText('Paid Now:', marginX + 200, y, 'F1', 9, 0.25);
      drawText(formatMoneyAscii(paidNow), rightX - 80, y, 'F1', 9, 0.1);
      y -= 13;
    }
    drawText('Balance Due:', marginX + 200, y, 'F2', 9.5, 0.1);
    drawText(formatMoneyAscii(due), rightX - 80, y, 'F2', 9.5, 0.1);
    y -= 13;
    if (bill.dueDate) {
      drawText(`Due Date: ${bill.dueDate}`, marginX + 200, y, 'F1', 8.5, 0.35);
      y -= 13;
    }
  }

  if (shop.upiId) {
    drawText(`Pay UPI ID: ${truncateAscii(shop.upiId, 42)}`, marginX, y, 'F2', 8.5, 0.25);
    y -= 13;
  }

  drawRule(Math.max(36, y), 0.4, 0.8);
  drawText(
    'Generated via BillBook: GST & Udhaar Khata • by RR Tech Labs',
    marginX,
    Math.max(22, y - 13),
    'F1',
    7.5,
    0.45
  );

  const streamContent = ops.join('\n') + '\n';
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n';
  let body = header;
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(body.length);
    body += obj;
  }

  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  const encoder = new TextEncoder();
  return encoder.encode(body);
}

export function buildBillPdfBlob(
  bill: Bill,
  shop: ShopProfile,
  lang: Language = 'en'
): Blob {
  const bytes = buildBillPdfBytes(bill, shop, lang);
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

export function downloadBillPdfSnippet(
  bill: Bill,
  shop: ShopProfile,
  lang: Language = 'en'
): string {
  const blob = buildBillPdfBlob(bill, shop, lang);
  const safeInv = (bill.invoiceNumber || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeInv}_BillBook.pdf`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return fileName;
}

export async function shareBillWithWhatsAppAndPdf(
  bill: Bill,
  shop: ShopProfile,
  lang: Language = 'en'
): Promise<'shared-file' | 'downloaded-pdf-and-whatsapp' | 'cancelled'> {
  const text = buildWhatsAppBillMessage(bill, shop, lang);
  const blob = buildBillPdfBlob(bill, shop, lang);
  const safeInv = (bill.invoiceNumber || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeInv}_BillBook.pdf`;
  const pdfFile = new File([blob], fileName, { type: 'application/pdf' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      if (navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `${shop.shopName || 'BillBook'} - ${bill.invoiceNumber}`,
          text,
          files: [pdfFile],
        });
        return 'shared-file';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  // Fallback for desktop browsers / restricted frames: save PDF snippet + open prefilled WhatsApp text link
  downloadBillPdfSnippet(bill, shop, lang);
  const waUrl = getWhatsAppShareUrl(bill, shop, lang);
  const link = document.createElement('a');
  link.href = waUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return 'downloaded-pdf-and-whatsapp';
}
