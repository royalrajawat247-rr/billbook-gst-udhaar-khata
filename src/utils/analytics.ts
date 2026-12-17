import { Bill, KhataTransaction } from '../types';

export interface ChartDataPoint {
  label: string; // e.g. "Mon" or "12 Dec"
  fullDate: string; // "YYYY-MM-DD"
  sales: number;
  creditGiven: number;
  cashReceived: number;
}

export interface AnalyticsSummary {
  period: 'week' | 'month';
  totalSales: number;
  totalCreditGiven: number;
  totalCashReceived: number;
  netCashFlow: number;
  dataPoints: ChartDataPoint[];
}

export function computeAnalytics(
  bills: Bill[],
  transactions: KhataTransaction[],
  period: 'week' | 'month' = 'week'
): AnalyticsSummary {
  const numDays = period === 'week' ? 7 : 30;
  const now = new Date();
  const dayBuckets: Map<string, { sales: number; creditGiven: number; cashReceived: number; label: string }> = new Map();

  // Initialize buckets for the last N days
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const label =
      period === 'week'
        ? d.toLocaleDateString('en-US', { weekday: 'short' })
        : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

    dayBuckets.set(dateStr, { sales: 0, creditGiven: 0, cashReceived: 0, label });
  }

  // Aggregate bills
  for (const b of bills) {
    const dateStr = (b.date || '').slice(0, 10);
    const bucket = dayBuckets.get(dateStr);
    if (bucket) {
      bucket.sales += b.totalAmount || 0;
      if (b.paymentStatus === 'Credit') {
        const paidNow = Math.min(b.totalAmount || 0, Math.max(0, b.paidAmount || 0));
        bucket.cashReceived += paidNow;
        bucket.creditGiven += Math.max(0, (b.totalAmount || 0) - paidNow);
      } else if (b.paymentStatus === 'Cash' || b.paymentStatus === 'UPI' || b.paymentStatus === 'Paid') {
        bucket.cashReceived += b.totalAmount || 0;
      } else if (b.paymentStatus === 'Split') {
        bucket.cashReceived += (b.cashAmount || 0) + (b.upiAmount || 0);
      }
    }
  }

  // Aggregate khata transactions
  for (const tx of transactions) {
    const dateStr = (tx.date || '').slice(0, 10);
    const bucket = dayBuckets.get(dateStr);
    if (bucket) {
      if (tx.type === 'YOU_GAVE') {
        bucket.creditGiven += tx.amount || 0;
      } else if (tx.type === 'YOU_GOT') {
        bucket.cashReceived += tx.amount || 0;
      }
    }
  }

  let totalSales = 0;
  let totalCreditGiven = 0;
  let totalCashReceived = 0;
  const dataPoints: ChartDataPoint[] = [];

  dayBuckets.forEach((val, dateStr) => {
    totalSales += val.sales;
    totalCreditGiven += val.creditGiven;
    totalCashReceived += val.cashReceived;

    dataPoints.push({
      label: val.label,
      fullDate: dateStr,
      sales: Math.round(val.sales * 100) / 100,
      creditGiven: Math.round(val.creditGiven * 100) / 100,
      cashReceived: Math.round(val.cashReceived * 100) / 100,
    });
  });

  return {
    period,
    totalSales: Math.round(totalSales * 100) / 100,
    totalCreditGiven: Math.round(totalCreditGiven * 100) / 100,
    totalCashReceived: Math.round(totalCashReceived * 100) / 100,
    netCashFlow: Math.round((totalCashReceived - totalCreditGiven) * 100) / 100,
    dataPoints,
  };
}
