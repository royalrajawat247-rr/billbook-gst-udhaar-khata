import {
  Bill,
  BillItem,
  CashbookEntry,
  CatalogItem,
  Customer,
  ExpenseCategory,
  ExpenseEntry,
  KhataTransaction,
  ShopProfile,
} from '../types';
import { formatINR } from './billing';

/**
 * Deducts billed item quantities from matching catalog/inventory items (case-insensitive name match).
 */
export function deductInventoryForBill(
  catalog: CatalogItem[],
  billItems: BillItem[]
): CatalogItem[] {
  if (!catalog.length || !billItems.length) return catalog;

  return catalog.map((cat) => {
    const matchedQty = billItems
      .filter((bi) => bi.name.trim().toLowerCase() === cat.name.trim().toLowerCase())
      .reduce((sum, bi) => sum + Math.max(0, bi.qty || 0), 0);

    if (matchedQty <= 0) return cat;
    return {
      ...cat,
      stockQty: Math.max(0, Math.round((cat.stockQty - matchedQty) * 100) / 100),
    };
  });
}

/**
 * Computes Today's Galla Close Summary across Bills, Khata collections, and Shop Cashbook.
 */
export function computeTodayGallaSummary(
  bills: Bill[],
  transactions: KhataTransaction[],
  cashbook: CashbookEntry[],
  todayDate: string = new Date().toISOString().split('T')[0]
): {
  date: string;
  cashSales: number;
  upiSales: number;
  newUdhaar: number;
  collectedUdhaar: number;
  cashbookIn: number;
  cashbookOut: number;
  netGallaCash: number;
  totalBusiness: number;
} {
  let cashSales = 0;
  let upiSales = 0;
  let newUdhaar = 0;

  for (const b of bills) {
    if ((b.date || '').slice(0, 10) !== todayDate) continue;
    if (b.paymentStatus === 'Cash' || b.paymentStatus === 'Paid') {
      cashSales += b.totalAmount || 0;
    } else if (b.paymentStatus === 'UPI') {
      upiSales += b.totalAmount || 0;
    } else if (b.paymentStatus === 'Split') {
      cashSales += b.cashAmount || 0;
      upiSales += b.upiAmount || 0;
    } else if (b.paymentStatus === 'Credit') {
      newUdhaar += b.totalAmount || 0;
    }
  }

  let collectedUdhaar = 0;
  for (const tx of transactions) {
    if ((tx.date || '').slice(0, 10) !== todayDate) continue;
    if (tx.type === 'YOU_GOT') {
      collectedUdhaar += tx.amount || 0;
    } else if (tx.type === 'YOU_GAVE' && !tx.billId) {
      newUdhaar += tx.amount || 0;
    }
  }

  let cashbookIn = 0;
  let cashbookOut = 0;
  for (const entry of cashbook) {
    if ((entry.date || '').slice(0, 10) !== todayDate) continue;
    if (entry.type === 'IN') cashbookIn += entry.amount || 0;
    else cashbookOut += entry.amount || 0;
  }

  const netGallaCash = Math.round((cashSales + collectedUdhaar + cashbookIn - cashbookOut) * 100) / 100;
  const totalBusiness = Math.round((cashSales + upiSales + newUdhaar) * 100) / 100;

  return {
    date: todayDate,
    cashSales: Math.round(cashSales * 100) / 100,
    upiSales: Math.round(upiSales * 100) / 100,
    newUdhaar: Math.round(newUdhaar * 100) / 100,
    collectedUdhaar: Math.round(collectedUdhaar * 100) / 100,
    cashbookIn: Math.round(cashbookIn * 100) / 100,
    cashbookOut: Math.round(cashbookOut * 100) / 100,
    netGallaCash,
    totalBusiness,
  };
}

/**
 * Margin, Markup & Net Profit Calculator (supports GST inclusive / exclusive)
 */
export function calculateMarginMarkup(
  costPrice: number,
  sellingPrice: number,
  discountPercent: number = 0,
  gstRate: number = 0,
  gstInclusive: boolean = true
): {
  effectiveSellingPrice: number;
  basePriceExGst: number;
  gstAmount: number;
  netProfit: number;
  marginPercent: number;
  markupPercent: number;
} {
  const safeCost = Math.max(0, costPrice || 0);
  const safeSell = Math.max(0, sellingPrice || 0);
  const safeDisc = Math.min(100, Math.max(0, discountPercent || 0));
  const safeGst = Math.max(0, gstRate || 0);

  const discountedSell = safeSell * (1 - safeDisc / 100);

  let basePriceExGst = discountedSell;
  let gstAmount = 0;
  let finalCustomerPrice = discountedSell;

  if (safeGst > 0) {
    if (gstInclusive) {
      basePriceExGst = discountedSell / (1 + safeGst / 100);
      gstAmount = discountedSell - basePriceExGst;
      finalCustomerPrice = discountedSell;
    } else {
      basePriceExGst = discountedSell;
      gstAmount = (discountedSell * safeGst) / 100;
      finalCustomerPrice = discountedSell + gstAmount;
    }
  }

  const netProfit = basePriceExGst - safeCost;
  const marginPercent = basePriceExGst > 0 ? (netProfit / basePriceExGst) * 100 : 0;
  const markupPercent = safeCost > 0 ? (netProfit / safeCost) * 100 : 0;

  return {
    effectiveSellingPrice: Math.round(finalCustomerPrice * 100) / 100,
    basePriceExGst: Math.round(basePriceExGst * 100) / 100,
    gstAmount: Math.round(gstAmount * 100) / 100,
    netProfit: Math.round(netProfit * 100) / 100,
    marginPercent: Math.round(marginPercent * 100) / 100,
    markupPercent: Math.round(markupPercent * 100) / 100,
  };
}

/**
 * Loose Weight & Unit Price Converter (Kg -> Grams, Liter -> ml, Dozen -> Pieces)
 */
export function calculateLooseWeightPrice(
  baseRate: number,
  unitType: 'kg' | 'liter' | 'dozen',
  targetSubQty: number
): {
  priceForQty: number;
  perUnitRate: number;
  subUnitLabel: string;
} {
  const safeRate = Math.max(0, baseRate || 0);
  const safeQty = Math.max(0, targetSubQty || 0);

  const divisor = unitType === 'dozen' ? 12 : 1000;
  const subUnitLabel = unitType === 'kg' ? 'g' : unitType === 'liter' ? 'ml' : 'pcs';
  const perUnitRate = safeRate / divisor;
  const priceForQty = perUnitRate * safeQty;

  return {
    priceForQty: Math.round(priceForQty * 100) / 100,
    perUnitRate: Math.round(perUnitRate * 10000) / 10000,
    subUnitLabel,
  };
}

/**
 * Vyaj & EMI Interest Calculator (Monthly ₹ per ₹100 Saikda OR Annual Bank %)
 */
export function calculateVyajOrEmi(
  principal: number,
  rate: number,
  months: number,
  rateMode: 'monthly_saikda' | 'annual_percent',
  interestType: 'simple' | 'compound' | 'emi'
): {
  totalInterest: number;
  totalPayable: number;
  monthlyEmi: number;
  effectiveMonthlyRatePercent: number;
} {
  const P = Math.max(0, principal || 0);
  const N = Math.max(1, Math.round(months || 1));
  const R = Math.max(0, rate || 0);

  // Monthly interest rate as decimal
  const monthlyRateDec = rateMode === 'monthly_saikda' ? R / 100 : R / 12 / 100;
  const effectiveMonthlyRatePercent = Math.round(monthlyRateDec * 10000) / 100;

  // True reducing-balance EMI: P * r * (1 + r)^n / ((1 + r)^n - 1)
  const reducingEmi =
    monthlyRateDec === 0
      ? P / N
      : (P * monthlyRateDec * Math.pow(1 + monthlyRateDec, N)) /
        (Math.pow(1 + monthlyRateDec, N) - 1);

  let totalInterest = 0;
  let totalPayable = P;
  const monthlyEmi = reducingEmi;

  if (interestType === 'simple') {
    totalInterest = P * monthlyRateDec * N;
    totalPayable = P + totalInterest;
  } else if (interestType === 'compound') {
    totalPayable = P * Math.pow(1 + monthlyRateDec, N);
    totalInterest = totalPayable - P;
  } else {
    if (monthlyRateDec === 0) {
      totalPayable = P;
      totalInterest = 0;
    } else {
      totalPayable = reducingEmi * N;
      totalInterest = totalPayable - P;
    }
  }

  return {
    totalInterest: Math.round(totalInterest * 100) / 100,
    totalPayable: Math.round(totalPayable * 100) / 100,
    monthlyEmi: Math.round(monthlyEmi * 100) / 100,
    effectiveMonthlyRatePercent,
  };
}

/**
 * Discount & Combo Offer Calculator (Buy X Get Y vs Flat ₹ Off vs % Off)
 */
export function calculateComboComparison(
  unitMrp: number,
  buyQty: number,
  freeQty: number,
  flatOff: number,
  percentOff: number
): {
  totalUnits: number;
  mrpTotal: number;
  bogoTotal: number;
  bogoEffectiveUnit: number;
  bogoSavingsPercent: number;
  flatOffTotal: number;
  percentOffTotal: number;
  bestOffer: 'BOGO' | 'FLAT' | 'PERCENT';
} {
  const mrp = Math.max(0, unitMrp || 0);
  const buy = Math.max(1, Math.round(buyQty || 1));
  const free = Math.max(0, Math.round(freeQty || 0));
  const totalUnits = buy + free;
  const mrpTotal = mrp * totalUnits;

  const bogoTotal = mrp * buy;
  const bogoEffectiveUnit = totalUnits > 0 ? bogoTotal / totalUnits : 0;
  const bogoSavingsPercent = mrpTotal > 0 ? ((mrpTotal - bogoTotal) / mrpTotal) * 100 : 0;

  const flatOffTotal = Math.max(0, mrpTotal - Math.max(0, flatOff || 0));
  const percentOffTotal = Math.max(0, mrpTotal * (1 - Math.min(100, Math.max(0, percentOff || 0)) / 100));

  let bestOffer: 'BOGO' | 'FLAT' | 'PERCENT' = 'BOGO';
  if (flatOffTotal < bogoTotal && flatOffTotal <= percentOffTotal) {
    bestOffer = 'FLAT';
  } else if (percentOffTotal < bogoTotal && percentOffTotal < flatOffTotal) {
    bestOffer = 'PERCENT';
  }

  return {
    totalUnits,
    mrpTotal: Math.round(mrpTotal * 100) / 100,
    bogoTotal: Math.round(bogoTotal * 100) / 100,
    bogoEffectiveUnit: Math.round(bogoEffectiveUnit * 100) / 100,
    bogoSavingsPercent: Math.round(bogoSavingsPercent * 100) / 100,
    flatOffTotal: Math.round(flatOffTotal * 100) / 100,
    percentOffTotal: Math.round(percentOffTotal * 100) / 100,
    bestOffer,
  };
}

/**
 * Split Bill & Group Payment Calculator
 */
export function calculateSplitPayment(
  totalBill: number,
  cashPaid: number,
  upiPaid: number,
  groupCount: number = 1
): {
  totalCollected: number;
  pendingUdhaar: number;
  changeToReturn: number;
  perPersonShare: number;
  status: 'SETTLED' | 'PENDING_UDHAAR' | 'CHANGE_DUE';
} {
  const total = Math.max(0, totalBill || 0);
  const cash = Math.max(0, cashPaid || 0);
  const upi = Math.max(0, upiPaid || 0);
  const people = Math.max(1, Math.round(groupCount || 1));

  const totalCollected = Math.round((cash + upi) * 100) / 100;
  const diff = Math.round((total - totalCollected) * 100) / 100;

  let pendingUdhaar = 0;
  let changeToReturn = 0;
  let status: 'SETTLED' | 'PENDING_UDHAAR' | 'CHANGE_DUE' = 'SETTLED';

  if (diff > 0.01) {
    pendingUdhaar = diff;
    status = 'PENDING_UDHAAR';
  } else if (diff < -0.01) {
    changeToReturn = Math.abs(diff);
    status = 'CHANGE_DUE';
  }

  return {
    totalCollected,
    pendingUdhaar,
    changeToReturn,
    perPersonShare: Math.round((total / people) * 100) / 100,
    status,
  };
}

/**
 * Classifies customer dueDate relative to today
 */
export function getDueStatus(
  dueDate: string | undefined,
  runningBalance: number,
  todayDate: string = new Date().toISOString().split('T')[0]
): 'DUE_TODAY' | 'OVERDUE' | 'UPCOMING' | 'NONE' {
  if (!dueDate || runningBalance <= 0) return 'NONE';
  if (dueDate === todayDate) return 'DUE_TODAY';
  if (dueDate < todayDate) return 'OVERDUE';
  return 'UPCOMING';
}

/**
 * Generates clean RFC-4180 CSV content for Khata ledger export
 */
export function buildLedgerCsv(
  customers: Customer[],
  transactions: KhataTransaction[],
  filterCustomerId?: string
): string {
  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[] = [
    ['Date', 'Customer Name', 'Phone', 'Entry Type', 'Amount (INR)', 'Description', 'Current Customer Balance'].join(','),
  ];

  const custMap = new Map<string, Customer>();
  for (const c of customers) custMap.set(c.id, c);

  const targetTxs = filterCustomerId
    ? transactions.filter((t) => t.customerId === filterCustomerId)
    : transactions;

  const sorted = [...targetTxs].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  for (const tx of sorted) {
    const cust = custMap.get(tx.customerId);
    rows.push(
      [
        escapeCsv(tx.date),
        escapeCsv(tx.customerName || cust?.name),
        escapeCsv(tx.customerPhone || cust?.phone),
        escapeCsv(tx.type === 'YOU_GAVE' ? 'You Gave (Debit)' : 'You Got (Credit)'),
        escapeCsv(tx.amount),
        escapeCsv(tx.description),
        escapeCsv(cust?.runningBalance ?? 0),
      ].join(',')
    );
  }

  return rows.join('\n');
}

/**
 * Renders a crisp offline 58mm or 80mm thermal receipt directly onto an offscreen HTML5 Canvas and returns PNG data URL.
 */
export function renderThermalReceiptToDataUrl(
  bill: Bill,
  shop: ShopProfile,
  widthMm: 58 | 80 = 58
): string {
  if (typeof document === 'undefined') return '';

  const width = widthMm === 58 ? 384 : 576;
  const lineHeight = 24;
  const itemLinesCount = bill.items.length;
  const extraTaxLines = (bill.cgst > 0 ? 2 : 0) + (bill.igst > 0 ? 1 : 0) + (bill.discountTotal > 0 ? 1 : 0);
  const extraCreditLines =
    bill.paymentStatus === 'Credit'
      ? (bill.paidAmount ? 1 : 0) + 1 + (bill.dueDate ? 1 : 0)
      : 0;
  const height = Math.max(420, 290 + itemLinesCount * 26 + (extraTaxLines + extraCreditLines) * 22);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#111111';
  let y = 32;

  const centerText = (text: string, font: string) => {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.fillText(text, width / 2, y);
    y += lineHeight;
  };

  const drawDashed = () => {
    ctx.save();
    ctx.strokeStyle = '#71717a';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(16, y - 8);
    ctx.lineTo(width - 16, y - 8);
    ctx.stroke();
    ctx.restore();
    y += 12;
  };

  const rowText = (left: string, right: string, font: string) => {
    ctx.font = font;
    ctx.textAlign = 'left';
    ctx.fillText(left, 16, y);
    ctx.textAlign = 'right';
    ctx.fillText(right, width - 16, y);
    y += lineHeight;
  };

  centerText((shop.shopName || 'BILLBOOK STORE').toUpperCase(), 'bold 18px monospace');
  if (shop.address) centerText(shop.address.slice(0, 40), '12px monospace');
  if (shop.phone) centerText(`Tel: ${shop.phone}`, '12px monospace');
  if (shop.gstin) centerText(`GSTIN: ${shop.gstin}`, 'bold 12px monospace');

  y += 4;
  drawDashed();

  rowText(`INV: ${bill.invoiceNumber}`, bill.date, '13px monospace');
  rowText(`Cust: ${bill.customerName.slice(0, 22)}`, `Pay: ${bill.paymentStatus}`, '13px monospace');
  drawDashed();

  rowText('ITEM (QTY x RATE)', 'AMT', 'bold 12px monospace');
  for (const item of bill.items) {
    const label = `${item.name.slice(0, widthMm === 58 ? 16 : 26)} (${item.qty}x${item.rate})`;
    rowText(label, `Rs.${item.amount.toFixed(2)}`, '12px monospace');
  }
  drawDashed();

  rowText('Subtotal', `Rs.${bill.subtotal.toFixed(2)}`, '12px monospace');
  if (bill.discountTotal > 0) {
    rowText('Discount', `-Rs.${bill.discountTotal.toFixed(2)}`, '12px monospace');
  }
  if (bill.cgst > 0) {
    rowText(`CGST (${bill.taxRate / 2}%)`, `Rs.${bill.cgst.toFixed(2)}`, '12px monospace');
    rowText(`SGST (${bill.taxRate / 2}%)`, `Rs.${bill.sgst.toFixed(2)}`, '12px monospace');
  }
  if (bill.igst > 0) {
    rowText(`IGST (${bill.taxRate}%)`, `Rs.${bill.igst.toFixed(2)}`, '12px monospace');
  }
  rowText('GRAND TOTAL', formatINR(bill.totalAmount), 'bold 16px monospace');

  if (bill.paymentStatus === 'Credit') {
    const paidNow = Math.min(bill.totalAmount, Math.max(0, bill.paidAmount || 0));
    const balanceDue = Math.max(0, bill.totalAmount - paidNow);
    if (paidNow > 0) {
      rowText('Paid Now', formatINR(paidNow), '12px monospace');
    }
    rowText('Balance Due', formatINR(balanceDue), 'bold 13px monospace');
    if (bill.dueDate) {
      rowText('Due Date', bill.dueDate, '12px monospace');
    }
  }

  y += 6;
  drawDashed();
  if (shop.upiId) centerText(`UPI: ${shop.upiId}`, '12px monospace');
  if (shop.termsAndConditions) {
    centerText(shop.termsAndConditions.split('\n')[0].slice(0, 42), '10px monospace');
  }
  centerText('*** THANK YOU! VISIT AGAIN ***', 'bold 12px monospace');

  return canvas.toDataURL('image/png');
}

export const PRIMARY_EXPENSE_CATEGORIES: Array<'Rent' | 'Electricity' | 'Stock Purchase' | 'Staff' | 'Other'> = [
  'Rent',
  'Electricity',
  'Stock Purchase',
  'Staff',
  'Other',
];

export function normalizeExpenseCategory(
  category: ExpenseCategory | string
): 'Rent' | 'Electricity' | 'Stock Purchase' | 'Staff' | 'Other' {
  if (category === 'Rent') return 'Rent';
  if (category === 'Electricity') return 'Electricity';
  if (category === 'Stock Purchase' || category === 'Stock') return 'Stock Purchase';
  if (category === 'Staff') return 'Staff';
  return 'Other';
}

export function computeCollectedSales(bills: Bill[]): number {
  const total = bills.reduce((sum, b) => {
    if (b.paymentStatus === 'Cash' || b.paymentStatus === 'UPI' || b.paymentStatus === 'Paid') {
      return sum + (b.totalAmount || 0);
    }
    if (b.paymentStatus === 'Split') {
      return sum + (b.cashAmount || 0) + (b.upiAmount || 0);
    }
    if (b.paymentStatus === 'Credit') {
      return sum + Math.min(b.totalAmount || 0, Math.max(0, b.paidAmount || 0));
    }
    return sum;
  }, 0);
  return Math.round(total * 100) / 100;
}

export function computeNetProfitSummary(
  bills: Bill[],
  expenses: ExpenseEntry[]
): {
  collectedSales: number;
  totalExpenses: number;
  netProfit: number;
} {
  const collectedSales = computeCollectedSales(bills);
  const totalExpenses =
    Math.round(expenses.reduce((sum, e) => sum + Math.max(0, e.amount || 0), 0) * 100) / 100;
  const netProfit = Math.round((collectedSales - totalExpenses) * 100) / 100;
  return { collectedSales, totalExpenses, netProfit };
}

export const BACKUP_REMINDER_INTERVAL_MS = 24 * 60 * 60 * 1000;

export function isDailyBackupDue(
  hasRecords: boolean,
  lastBackupAt: number | null | undefined,
  now: number = Date.now()
): boolean {
  if (!hasRecords) return false;
  if (!lastBackupAt || !Number.isFinite(lastBackupAt) || lastBackupAt <= 0) return true;
  return now - lastBackupAt >= BACKUP_REMINDER_INTERVAL_MS;
}

export function filterCatalogSuggestions(
  catalog: CatalogItem[],
  query: string,
  limit: number = 6
): CatalogItem[] {
  const q = (query || '').trim().toLowerCase();
  if (!q || catalog.length === 0) return [];

  const startsWith: CatalogItem[] = [];
  const contains: CatalogItem[] = [];

  for (const item of catalog) {
    const nameLower = item.name.trim().toLowerCase();
    if (nameLower.startsWith(q)) {
      startsWith.push(item);
    } else if (nameLower.includes(q)) {
      contains.push(item);
    }
  }

  return [...startsWith, ...contains].slice(0, Math.max(1, limit));
}

