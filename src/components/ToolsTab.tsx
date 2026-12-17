import React, { useState } from 'react';
import { Mic, Calculator, Coins, TrendingUp, Sparkles, RefreshCw, Copy, Check } from 'lucide-react';
import {
  Bill,
  CashbookEntry,
  CatalogItem,
  ExpenseEntry,
  KhataTransaction,
  Language,
  ShopProfile,
  StaffMember,
} from '../types';
import { computeAnalytics } from '../utils/analytics';
import { formatINR } from '../utils/billing';
import { AnalyticsCanvasChart } from './AnalyticsCanvasChart';
import { MonthlyGstSummaryCard } from './MonthlyGstSummaryCard';
import { ToolsUtilitiesPart1 } from './ToolsUtilitiesPart1';
import { ToolsUtilitiesPart2 } from './ToolsUtilitiesPart2';

interface ToolsTabProps {
  bills: Bill[];
  transactions: KhataTransaction[];
  cashbook: CashbookEntry[];
  catalog: CatalogItem[];
  staff: StaffMember[];
  expenses: ExpenseEntry[];
  shop: ShopProfile;
  lang: Language;
  onOpenVoice: () => void;
  onAddCatalogItem: (item: Omit<CatalogItem, 'id'>) => void;
  onUpdateCatalogStock: (id: string, delta: number) => void;
  onDeleteCatalogItem: (id: string) => void;
  onInsertSkuToBill: (item: CatalogItem) => void;
  onAddStaff: (name: string, role: string, dailyWage: number) => void;
  onMarkAttendance: (staffId: string, date: string, status: 'P' | 'H' | 'A') => void;
  onAddKharchi: (staffId: string, amount: number, note: string) => void;
  onDeleteStaff: (staffId: string) => void;
  onAddExpense: (entry: Omit<ExpenseEntry, 'id' | 'createdAt'>) => void;
  onDeleteExpense: (id: string) => void;
}

export const ToolsTab: React.FC<ToolsTabProps> = ({
  bills,
  transactions,
  cashbook,
  catalog,
  staff,
  expenses,
  shop,
  lang,
  onOpenVoice,
  onAddCatalogItem,
  onUpdateCatalogStock,
  onDeleteCatalogItem,
  onInsertSkuToBill,
  onAddStaff,
  onMarkAttendance,
  onAddKharchi,
  onDeleteStaff,
  onAddExpense,
  onDeleteExpense,
}) => {
  const isHi = lang === 'hi';

  // Analytics Period Toggle
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const analytics = computeAnalytics(bills, transactions, period);

  // GST Calculator State
  const [gstAmount, setGstAmount] = useState<string>('1000');
  const [gstRate, setGstRate] = useState<number>(18);
  const [gstMode, setGstMode] = useState<'forward' | 'reverse'>('forward');

  const baseInput = parseFloat(gstAmount) || 0;
  let gstCalculatedTax = 0;
  let gstCalculatedTotal = 0;
  let gstCalculatedBase = 0;

  if (gstMode === 'forward') {
    gstCalculatedBase = baseInput;
    gstCalculatedTax = (baseInput * gstRate) / 100;
    gstCalculatedTotal = baseInput + gstCalculatedTax;
  } else {
    gstCalculatedBase = baseInput / (1 + gstRate / 100);
    gstCalculatedTax = baseInput - gstCalculatedBase;
    gstCalculatedTotal = baseInput;
  }

  // Cash Denomination Counter State
  const [denominations, setDenominations] = useState<Record<number, number>>({
    2000: 0,
    500: 0,
    200: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0,
    5: 0,
  });

  const [copiedCash, setCopiedCash] = useState(false);

  const handleDenomChange = (val: number, count: number) => {
    setDenominations((prev) => ({
      ...prev,
      [val]: Math.max(0, count || 0),
    }));
  };

  const handleResetCash = () => {
    setDenominations({ 2000: 0, 500: 0, 200: 0, 100: 0, 50: 0, 20: 0, 10: 0, 5: 0 });
  };

  let totalCashNotes = 0;
  let totalCashAmount = 0;
  Object.entries(denominations).forEach(([val, count]) => {
    totalCashNotes += count;
    totalCashAmount += Number(val) * count;
  });

  const handleCopyCashSummary = () => {
    const lines = Object.entries(denominations)
      .filter(([_, count]) => count > 0)
      .map(([val, count]) => `₹${val} × ${count} = ₹${Number(val) * count}`)
      .join('\n');

    const summaryText = `💵 Cash Counter Summary\n${lines}\n----------------\nTotal Notes: ${totalCashNotes}\nGrand Total: ${formatINR(
      totalCashAmount
    )}`;
    navigator.clipboard.writeText(summaryText);
    setCopiedCash(true);
    setTimeout(() => setCopiedCash(false), 2000);
  };

  // Max value for CSS cashflow bars
  const maxBarPoint = Math.max(
    100,
    ...analytics.dataPoints.map((d) => Math.max(d.cashReceived, d.creditGiven))
  );

  return (
    <div className="space-y-2">
      {/* Voice Entry Quick Banner */}
      <div className="glass-panel border border-amber-500/30 rounded-2xl p-3 shadow-xl flex items-center justify-between text-zinc-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
            <Mic width={16} height={16} className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              {isHi ? 'वॉयस बोलकर त्वरित एंट्री' : 'Voice-Assisted Quick Entry'}
              <Sparkles width={16} height={16} className="w-3.5 h-3.5 text-amber-400" />
            </h3>
            <p className="text-[10px] text-zinc-400">
              {isHi
                ? 'उदा: "Rahul ko 500 udhaar diye" या "Bill 1200 cash"'
                : 'e.g. "Rahul ko 500 udhaar diye" or "Bill 1200 cash"'}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenVoice}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-bold text-xs shadow-md shadow-amber-500/20 transition active:scale-95 whitespace-nowrap"
        >
          {isHi ? 'बोलें' : 'Speak'}
        </button>
      </div>

      {/* ANALYTICS VIEW & CASHFLOW BARS (ALWAYS VISIBLE) */}
      <div className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
          <div>
            <h3 className="text-[18px] font-bold text-white flex items-center gap-2 leading-tight">
              <TrendingUp width={16} height={16} className="w-4 h-4 text-cyan-400" />
              {isHi ? 'बिक्री, उधार व कैशफ़्लो विश्लेषण' : 'Analytics & Cashflow View'}
            </h3>
            <p className="text-[10px] text-zinc-400">
              {isHi ? 'ऑफ़लाइन लोकल रिकॉर्ड्स से रियल-टाइम ट्रेंड्स' : '100% Offline from local records'}
            </p>
          </div>

          <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[11px]">
            <button
              onClick={() => setPeriod('week')}
              className={`px-2.5 py-1 rounded font-medium transition ${
                period === 'week' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isHi ? 'इस सप्ताह' : 'This Week'}
            </button>
            <button
              onClick={() => setPeriod('month')}
              className={`px-2.5 py-1 rounded font-medium transition ${
                period === 'month' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isHi ? 'इस माह' : 'This Month'}
            </button>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 text-center">
            <span className="text-[9px] text-zinc-400 uppercase font-medium block">
              {isHi ? 'कुल बिक्री' : 'Total Sales'}
            </span>
            <span className="text-sm sm:text-base font-black text-cyan-400 font-mono block mt-0.5">
              {formatINR(analytics.totalSales)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 text-center">
            <span className="text-[9px] text-zinc-400 uppercase font-medium block">
              {isHi ? 'उधार दिया' : 'Pending Udhaar'}
            </span>
            <span className="text-sm sm:text-base font-black text-amber-400 font-mono block mt-0.5">
              {formatINR(analytics.totalCreditGiven)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 text-center">
            <span className="text-[9px] text-zinc-400 uppercase font-medium block">
              {isHi ? 'शुद्ध कैशफ़्लो' : 'Net Cash Flow'}
            </span>
            <span
              className={`text-sm sm:text-base font-black font-mono block mt-0.5 ${
                analytics.netCashFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatINR(analytics.netCashFlow)}
            </span>
          </div>
        </div>

        {/* Dependency-free HTML5 Canvas Chart */}
        <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
          <AnalyticsCanvasChart summary={analytics} lang={lang} />
        </div>

        {/* Lightweight CSS Daily Income vs Pending Udhaar Cashflow Bars */}
        <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-2">
          <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-wider block">
            {isHi ? 'दैनिक आय बनाम उधार (CSS कैशफ़्लो बार)' : 'Daily Income vs Udhaar Cashflow Bars'}
          </span>
          <div className="grid grid-cols-7 gap-1.5 items-end h-20 pt-2">
            {analytics.dataPoints.slice(-7).map((pt) => {
              const incH = Math.max(4, Math.round((pt.cashReceived / maxBarPoint) * 56));
              const crdH = Math.max(4, Math.round((pt.creditGiven / maxBarPoint) * 56));
              return (
                <div key={pt.fullDate} className="flex flex-col items-center gap-1">
                  <div className="flex items-end gap-0.5 h-14">
                    <div
                      className="w-2 rounded-t bg-emerald-400/90"
                      style={{ height: `${incH}px` }}
                      title={`Income: ${formatINR(pt.cashReceived)}`}
                    />
                    <div
                      className="w-2 rounded-t bg-amber-400/90"
                      style={{ height: `${crdH}px` }}
                      title={`Udhaar: ${formatINR(pt.creditGiven)}`}
                    />
                  </div>
                  <span className="text-[9px] text-zinc-400 font-mono">{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* GST CALCULATOR (ALWAYS VISIBLE) */}
      <div className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <h3 className="text-[18px] font-bold text-white flex items-center gap-2 leading-tight">
            <Calculator width={16} height={16} className="w-4 h-4 text-cyan-400" />
            {isHi ? 'स्मार्ट GST कैलकुलेटर' : 'Smart GST Calculator'}
          </h3>

          <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[11px]">
            <button
              onClick={() => setGstMode('forward')}
              className={`px-2 py-0.5 rounded font-medium transition ${
                gstMode === 'forward' ? 'bg-cyan-600 text-white' : 'text-zinc-400'
              }`}
            >
              {isHi ? 'GST जोड़ें (+)' : 'Add GST (+)'}
            </button>
            <button
              onClick={() => setGstMode('reverse')}
              className={`px-2 py-0.5 rounded font-medium transition ${
                gstMode === 'reverse' ? 'bg-cyan-600 text-white' : 'text-zinc-400'
              }`}
            >
              {isHi ? 'रिवर्स GST (-)' : 'Remove GST (-)'}
            </button>
          </div>
        </div>

        <div>
          <label className="text-[11px] text-zinc-400 block mb-1">
            {gstMode === 'forward'
              ? isHi
                ? 'मूल राशि (Base Amount ₹)'
                : 'Base Amount (₹)'
              : isHi
              ? 'कुल राशि (Total MRP Amount ₹)'
              : 'Total Amount Including GST (₹)'}
          </label>
          <input
            type="number"
            value={gstAmount}
            onChange={(e) => setGstAmount(e.target.value)}
            className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-sm font-bold text-white font-mono focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div>
          <label className="text-[11px] text-zinc-400 block mb-1">
            {isHi ? 'जीएसटी दर (GST Rate %)' : 'GST Rate (%)'}
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[5, 12, 18, 28].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setGstRate(rate)}
                className={`py-2 rounded-xl text-xs font-mono font-bold border transition ${
                  gstRate === rate
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                }`}
              >
                {rate}%
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-1.5 text-xs">
          <div className="flex justify-between text-zinc-400">
            <span>{isHi ? 'शुद्ध आधार मूल्य (Net Base):' : 'Net Base Price:'}</span>
            <span className="font-mono text-zinc-200">{formatINR(gstCalculatedBase)}</span>
          </div>
          <div className="flex justify-between text-zinc-400">
            <span>CGST ({gstRate / 2}%):</span>
            <span className="font-mono text-zinc-200">{formatINR(gstCalculatedTax / 2)}</span>
          </div>
          <div className="flex justify-between text-zinc-400">
            <span>SGST ({gstRate / 2}%):</span>
            <span className="font-mono text-zinc-200">{formatINR(gstCalculatedTax / 2)}</span>
          </div>
          <div className="flex justify-between text-sm font-black pt-2 border-t border-zinc-800 text-white">
            <span>{isHi ? 'कुल मूल्य (Final Amount):' : 'Final Amount:'}</span>
            <span className="text-cyan-400 font-mono">{formatINR(gstCalculatedTotal)}</span>
          </div>
        </div>
      </div>

      {/* MONTHLY GST SUMMARY & TAX RETURN REPORT */}
      <MonthlyGstSummaryCard bills={bills} shop={shop} lang={lang} />

      {/* CASH DENOMINATION COUNTER (ALWAYS VISIBLE) */}
      <div className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div>
            <h3 className="text-[18px] font-bold text-white flex items-center gap-2 leading-tight">
              <Coins width={16} height={16} className="w-4 h-4 text-cyan-400" />
              {isHi ? 'दुकान रोकड़ (कैश) काउंटर' : 'Cash Denomination Counter'}
            </h3>
            <p className="text-[10px] text-zinc-400">
              {isHi ? 'नोट गिनकर गल्ला मिलाएं' : 'Count drawer notes quickly'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopyCashSummary}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-cyan-400 text-xs flex items-center gap-1"
              title="Copy Summary"
            >
              {copiedCash ? (
                <Check width={16} height={16} className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy width={16} height={16} className="w-3.5 h-3.5" />
              )}
              <span className="text-[10px]">{copiedCash ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handleResetCash}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white"
              title="Reset All"
              aria-label="Reset cash counter"
            >
              <RefreshCw width={16} height={16} className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[2000, 500, 200, 100, 50, 20, 10, 5].map((val) => (
            <div
              key={val}
              className="p-2 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between"
            >
              <span className="font-mono font-bold text-xs text-amber-300 w-12">₹{val}</span>
              <span className="text-zinc-500 text-[10px]">×</span>
              <input
                type="number"
                min="0"
                value={denominations[val] || ''}
                onChange={(e) => handleDenomChange(val, parseInt(e.target.value) || 0)}
                placeholder="0"
                aria-label={`Count of ₹${val} notes`}
                className="w-14 h-9 px-2 rounded bg-zinc-950 border border-zinc-700 text-xs text-center font-mono text-white focus:outline-none focus:border-cyan-400"
              />
              <span className="text-[11px] font-mono font-semibold text-zinc-300 text-right w-16">
                ₹{val * (denominations[val] || 0)}
              </span>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-r from-zinc-950 to-zinc-900 border border-emerald-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-zinc-400 uppercase block">
              {isHi ? 'कुल नोट संख्या' : 'Total Notes'}:{' '}
              <strong className="text-zinc-200">{totalCashNotes}</strong>
            </span>
            <span className="text-xl font-black text-emerald-400 font-mono block">
              {formatINR(totalCashAmount)}
            </span>
          </div>
          <button
            onClick={handleCopyCashSummary}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
          >
            {isHi ? 'विवरण शेयर' : 'Copy Summary'}
          </button>
        </div>
      </div>

      {/* ALL 12 ALWAYS-VISIBLE BUSINESS UTILITIES STACKED BELOW */}
      <ToolsUtilitiesPart1
        bills={bills}
        transactions={transactions}
        cashbook={cashbook}
        catalog={catalog}
        shop={shop}
        lang={lang}
        onAddCatalogItem={onAddCatalogItem}
        onUpdateCatalogStock={onUpdateCatalogStock}
        onDeleteCatalogItem={onDeleteCatalogItem}
        onInsertSkuToBill={onInsertSkuToBill}
      />

      <ToolsUtilitiesPart2
        bills={bills}
        shop={shop}
        staff={staff}
        expenses={expenses}
        lang={lang}
        onAddStaff={onAddStaff}
        onMarkAttendance={onMarkAttendance}
        onAddKharchi={onAddKharchi}
        onDeleteStaff={onDeleteStaff}
        onAddExpense={onAddExpense}
        onDeleteExpense={onDeleteExpense}
      />
    </div>
  );
};
