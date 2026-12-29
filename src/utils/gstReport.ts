import { Bill, ShopProfile } from '../types';

export interface GstSlabSummary {
  rate: number;
  invoiceCount: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
}

export interface GstSlabChartPoint {
  rate: 0 | 5 | 12 | 18 | 28;
  invoiceCount: number;
  salesTotal: number;
  taxableValue: number;
  totalTax: number;
  sharePercent: number;
}

export interface MonthlyGstSummary {
  monthKey: string; // "YYYY-MM"
  totalInvoices: number;
  gstInvoicesCount: number;
  nonGstInvoicesCount: number;
  totalGrossSales: number;
  nonGstSales: number;
  totalTaxableValue: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  netTotalGst: number;
  slabs: GstSlabSummary[];
  slabChart: GstSlabChartPoint[];
  monthBills: Bill[];
}

const STANDARD_SLAB_RATES: ReadonlyArray<0 | 5 | 12 | 18 | 28> = [0, 5, 12, 18, 28];

const round2 = (n: number): number => Math.round((n || 0) * 100) / 100;

export function getAvailableGstMonths(bills: Bill[]): string[] {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const set = new Set<string>([currentMonth]);
  for (const b of bills) {
    const mk = (b.date || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(mk)) {
      set.add(mk);
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function computeMonthlyGstSummary(
  bills: Bill[],
  monthKey: string = new Date().toISOString().slice(0, 7)
): MonthlyGstSummary {
  const normalizedMonth = (monthKey || '').slice(0, 7);
  const monthBills = bills
    .filter((b) => (b.date || '').slice(0, 7) === normalizedMonth)
    .sort((a, b) => b.createdAt - a.createdAt);

  let gstInvoicesCount = 0;
  let nonGstInvoicesCount = 0;
  let totalGrossSales = 0;
  let nonGstSales = 0;
  let totalTaxableValue = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  const slabMap = new Map<number, GstSlabSummary>();
  const chartMap = new Map<0 | 5 | 12 | 18 | 28, { invoiceCount: number; salesTotal: number; taxableValue: number; totalTax: number }>(
    STANDARD_SLAB_RATES.map((r) => [r, { invoiceCount: 0, salesTotal: 0, taxableValue: 0, totalTax: 0 }])
  );

  for (const b of monthBills) {
    const gross = b.totalAmount || 0;
    totalGrossSales += gross;

    const isGstBill = b.taxType !== 'NONE' && (b.taxRate > 0 || b.cgst > 0 || b.sgst > 0 || b.igst > 0);
    if (!isGstBill) {
      nonGstInvoicesCount += 1;
      nonGstSales += gross;
      const zeroBucket = chartMap.get(0)!;
      zeroBucket.invoiceCount += 1;
      zeroBucket.salesTotal += gross;
      zeroBucket.taxableValue += Math.max(0, (b.subtotal || 0) - (b.discountTotal || 0));
      continue;
    }

    gstInvoicesCount += 1;
    const taxable = Math.max(0, (b.subtotal || 0) - (b.discountTotal || 0));
    const cgst = Math.max(0, b.cgst || 0);
    const sgst = Math.max(0, b.sgst || 0);
    const igst = Math.max(0, b.igst || 0);
    const taxSum = cgst + sgst + igst;

    totalTaxableValue += taxable;
    totalCgst += cgst;
    totalSgst += sgst;
    totalIgst += igst;

    const rate = b.taxRate || 0;
    const existing = slabMap.get(rate) || {
      rate,
      invoiceCount: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalTax: 0,
    };

    existing.invoiceCount += 1;
    existing.taxableValue += taxable;
    existing.cgst += cgst;
    existing.sgst += sgst;
    existing.igst += igst;
    existing.totalTax += taxSum;

    slabMap.set(rate, existing);

    if (rate === 0 || rate === 5 || rate === 12 || rate === 18 || rate === 28) {
      const bucket = chartMap.get(rate)!;
      bucket.invoiceCount += 1;
      bucket.salesTotal += gross;
      bucket.taxableValue += taxable;
      bucket.totalTax += taxSum;
    }
  }

  const slabs = Array.from(slabMap.values())
    .sort((a, b) => a.rate - b.rate)
    .map((s) => ({
      ...s,
      taxableValue: round2(s.taxableValue),
      cgst: round2(s.cgst),
      sgst: round2(s.sgst),
      igst: round2(s.igst),
      totalTax: round2(s.totalTax),
    }));

  const slabChart: GstSlabChartPoint[] = STANDARD_SLAB_RATES.map((rate) => {
    const entry = chartMap.get(rate)!;
    const sharePercent =
      totalGrossSales > 0 ? Math.round((entry.salesTotal / totalGrossSales) * 1000) / 10 : 0;
    return {
      rate,
      invoiceCount: entry.invoiceCount,
      salesTotal: round2(entry.salesTotal),
      taxableValue: round2(entry.taxableValue),
      totalTax: round2(entry.totalTax),
      sharePercent,
    };
  });

  return {
    monthKey: normalizedMonth,
    totalInvoices: monthBills.length,
    gstInvoicesCount,
    nonGstInvoicesCount,
    totalGrossSales: round2(totalGrossSales),
    nonGstSales: round2(nonGstSales),
    totalTaxableValue: round2(totalTaxableValue),
    totalCgst: round2(totalCgst),
    totalSgst: round2(totalSgst),
    totalIgst: round2(totalIgst),
    netTotalGst: round2(totalCgst + totalSgst + totalIgst),
    slabs,
    slabChart,
    monthBills,
  };
}

const escapeCsvCell = (val: string | number | undefined): string => {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export function buildMonthlyGstCsv(
  summary: MonthlyGstSummary,
  shop: ShopProfile
): string {
  const lines: string[] = [
    ['Shop Name', shop.shopName || 'BillBook Store', 'GSTIN', shop.gstin || 'N/A', 'Return Period', summary.monthKey]
      .map(escapeCsvCell)
      .join(','),
    '',
    ['Summary Metric', 'Amount (INR)'].map(escapeCsvCell).join(','),
    ['Total Gross Sales', summary.totalGrossSales].map(escapeCsvCell).join(','),
    ['Taxable Value (GST Bills)', summary.totalTaxableValue].map(escapeCsvCell).join(','),
    ['Net CGST', summary.totalCgst].map(escapeCsvCell).join(','),
    ['Net SGST', summary.totalSgst].map(escapeCsvCell).join(','),
    ['Net IGST', summary.totalIgst].map(escapeCsvCell).join(','),
    ['Total GST Tax Liability', summary.netTotalGst].map(escapeCsvCell).join(','),
    ['Non-GST / Exempt Sales', summary.nonGstSales].map(escapeCsvCell).join(','),
    '',
    ['Invoice No', 'Date', 'Customer', 'Tax Mode', 'GST Rate %', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Invoice Total']
      .map(escapeCsvCell)
      .join(','),
  ];

  for (const b of summary.monthBills) {
    const taxable = b.taxType === 'NONE' ? 0 : round2(Math.max(0, (b.subtotal || 0) - (b.discountTotal || 0)));
    lines.push(
      [
        b.invoiceNumber,
        b.date,
        b.customerName,
        b.taxType,
        b.taxRate,
        taxable,
        round2(b.cgst),
        round2(b.sgst),
        round2(b.igst),
        round2(b.totalAmount),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return lines.join('\n');
}

export type TaxComponentKey = 'CGST' | 'SGST' | 'IGST';

export interface TaxComponentComparisonItem {
  key: TaxComponentKey;
  amount: number;
  sharePercent: number;
  relativeBarPercent: number;
}

export function computeTaxComponentComparison(
  summary: Pick<MonthlyGstSummary, 'totalCgst' | 'totalSgst' | 'totalIgst' | 'netTotalGst'>
): TaxComponentComparisonItem[] {
  const cgst = round2(Math.max(0, summary.totalCgst || 0));
  const sgst = round2(Math.max(0, summary.totalSgst || 0));
  const igst = round2(Math.max(0, summary.totalIgst || 0));
  const totalTax = round2(cgst + sgst + igst);
  const maxComponent = Math.max(cgst, sgst, igst);

  const items: Array<{ key: TaxComponentKey; amount: number }> = [
    { key: 'CGST', amount: cgst },
    { key: 'SGST', amount: sgst },
    { key: 'IGST', amount: igst },
  ];

  return items.map((item) => ({
    key: item.key,
    amount: item.amount,
    sharePercent: totalTax > 0 ? Math.round((item.amount / totalTax) * 1000) / 10 : 0,
    relativeBarPercent:
      maxComponent > 0 && item.amount > 0
        ? Math.max(4, Math.round((item.amount / maxComponent) * 100))
        : 0,
  }));
}

