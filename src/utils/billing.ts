import { Bill, BillItem, Language, ShopProfile, TaxType } from '../types';

export function calculateItemAmount(qty: number, rate: number, discountPercent: number = 0): number {
  const safeQty = Math.max(0, qty || 0);
  const safeRate = Math.max(0, rate || 0);
  const safeDisc = Math.min(100, Math.max(0, discountPercent || 0));
  const base = safeQty * safeRate;
  const discounted = base - (base * safeDisc) / 100;
  return Math.round(discounted * 100) / 100;
}

export function calculateBillSummary(
  items: BillItem[],
  taxType: TaxType,
  taxRate: number
): {
  subtotal: number;
  discountTotal: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
} {
  let subtotal = 0;
  let totalWithItemDiscounts = 0;

  for (const item of items) {
    const base = item.qty * item.rate;
    subtotal += base;
    const discounted = base - (base * (item.discountPercent || 0)) / 100;
    totalWithItemDiscounts += discounted;
  }

  const discountTotal = Math.max(0, Math.round((subtotal - totalWithItemDiscounts) * 100) / 100);
  const taxableAmount = Math.round(totalWithItemDiscounts * 100) / 100;

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (taxType === 'GST' && taxRate > 0) {
    const halfRate = taxRate / 2;
    cgst = Math.round(((taxableAmount * halfRate) / 100) * 100) / 100;
    sgst = Math.round(((taxableAmount * halfRate) / 100) * 100) / 100;
  } else if (taxType === 'IGST' && taxRate > 0) {
    igst = Math.round(((taxableAmount * taxRate) / 100) * 100) / 100;
  }

  const grandTotal = Math.round(taxableAmount + cgst + sgst + igst);

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountTotal,
    taxableAmount,
    cgst,
    sgst,
    igst,
    totalAmount: grandTotal,
  };
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
  }).format(safe);
}

export function generateInvoiceNumber(existingCount: number, customPrefix?: string): string {
  const date = new Date();
  const year = date.getFullYear();
  const serial = String(existingCount + 1).padStart(3, '0');
  const trimmed = (customPrefix || '').trim();
  const prefix = trimmed || `INV-${year}-`;
  return `${prefix}${serial}`;
}

export function buildUPIPayUrl(
  upiId: string,
  merchantName: string,
  amount: number,
  invoiceNo: string
): string {
  const cleanUPI = (upiId || '').trim();
  if (!cleanUPI) return '';
  const cleanName = (merchantName || 'Merchant').trim();
  const safeAmount = Math.max(0, amount).toFixed(2);
  const note = `Invoice ${invoiceNo}`.trim();
  return `upi://pay?pa=${encodeURIComponent(cleanUPI)}&pn=${encodeURIComponent(
    cleanName
  )}&am=${encodeURIComponent(safeAmount)}&cu=INR&tn=${encodeURIComponent(note)}`;
}

export function buildWhatsAppBillMessage(
  bill: Bill,
  shop: ShopProfile,
  lang: Language = 'en'
): string {
  const isHi = lang === 'hi';
  const shopTitle = shop.shopName ? `*${shop.shopName}*` : '*BillBook Store*';
  const header = isHi ? `🧾 ${shopTitle} - बिल रसीद` : `🧾 ${shopTitle} - Invoice Receipt`;
  const gstLine = shop.gstin ? `GSTIN: ${shop.gstin}` : '';
  const invInfo = isHi
    ? `बिल नं: *${bill.invoiceNumber}*\nदिनांक: ${bill.date}`
    : `Invoice No: *${bill.invoiceNumber}*\nDate: ${bill.date}`;
  const custInfo = bill.customerName
    ? isHi
      ? `ग्राहक: ${bill.customerName}`
      : `Customer: ${bill.customerName}`
    : '';

  const itemLines = bill.items
    .map((item, idx) => {
      const disc = item.discountPercent ? ` (-${item.discountPercent}%)` : '';
      return `${idx + 1}. ${item.name} (${item.qty} × ₹${item.rate}${disc}) = *₹${item.amount}*`;
    })
    .join('\n');

  const taxDetails =
    bill.taxType === 'GST' && bill.taxRate > 0
      ? `\nCGST (${bill.taxRate / 2}%): ₹${bill.cgst}\nSGST (${bill.taxRate / 2}%): ₹${bill.sgst}`
      : bill.taxType === 'IGST' && bill.taxRate > 0
      ? `\nIGST (${bill.taxRate}%): ₹${bill.igst}`
      : '';

  const totalLine = isHi
    ? `कुल राशि (Total): *${formatINR(bill.totalAmount)}*`
    : `Grand Total: *${formatINR(bill.totalAmount)}*`;

  const paidNow = bill.paymentStatus === 'Credit' ? Math.min(bill.totalAmount, Math.max(0, bill.paidAmount || 0)) : 0;
  const remainingDue = bill.paymentStatus === 'Credit' ? Math.max(0, bill.totalAmount - paidNow) : 0;

  const creditBreakdown =
    bill.paymentStatus === 'Credit'
      ? [
          paidNow > 0
            ? isHi
              ? `अग्रिम जमा (Paid): *${formatINR(paidNow)}*`
              : `Paid Now: *${formatINR(paidNow)}*`
            : '',
          isHi
            ? `शेष बकाया (Balance Due): *${formatINR(remainingDue)}*`
            : `Balance Due: *${formatINR(remainingDue)}*`,
          bill.dueDate ? (isHi ? `देय तिथि (Due Date): *${bill.dueDate}*` : `Due Date: *${bill.dueDate}*`) : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '';

  const statusText = isHi
    ? `भुगतान स्थिति: *${bill.paymentStatus}*`
    : `Payment Status: *${bill.paymentStatus}*`;

  let upiPrompt = '';
  if (shop.upiId && (bill.paymentStatus === 'Credit' || bill.paymentStatus === 'UPI')) {
    const upiPayAmount = bill.paymentStatus === 'Credit' && remainingDue > 0 ? remainingDue : bill.totalAmount;
    const upiLink = buildUPIPayUrl(shop.upiId, shop.shopName || 'Shop', upiPayAmount, bill.invoiceNumber);
    upiPrompt = isHi
      ? `\n\n📲 UPI द्वारा भुगतान करें:\nUPI ID: *${shop.upiId}*\nपेमेंट लिंक: ${upiLink}`
      : `\n\n📲 Pay via UPI:\nUPI ID: *${shop.upiId}*\nPayment Link: ${upiLink}`;
  }

  const footer = isHi
    ? '\n\n🙏 हमारे साथ व्यापार करने के लिए धन्यवाद!'
    : '\n\n🙏 Thank you for doing business with us!';

  return [header, gstLine, invInfo, custInfo, '\n📋 Items:\n' + itemLines, taxDetails, totalLine, creditBreakdown, statusText, upiPrompt, footer]
    .filter(Boolean)
    .join('\n');
}
