import React, { useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { Bill, Language, ShopProfile } from '../types';
import { formatINR } from '../utils/billing';
import {
  buildMonthlyGstCsv,
  computeMonthlyGstSummary,
  computeTaxComponentComparison,
  getAvailableGstMonths,
} from '../utils/gstReport';
import { computeTiltAngles } from '../utils/tilt3d';
import { AnimatedCounter } from './AnimatedCounter';

interface MonthlyGstSummaryCardProps {
  bills: Bill[];
  shop: ShopProfile;
  lang: Language;
}

interface TaxReportTiltCardProps {
  delayMs: number;
  className: string;
  maxTiltDeg?: number;
  children: React.ReactNode;
}

const TaxReportTiltCard: React.FC<TaxReportTiltCardProps> = ({
  delayMs,
  className,
  maxTiltDeg = 6,
  children,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const { rotateX, rotateY, glareX, glareY } = computeTiltAngles(
      e.clientX,
      e.clientY,
      rect,
      maxTiltDeg
    );
    el.classList.add('is-tilting');
    el.style.setProperty('--tilt-x', `${rotateX}deg`);
    el.style.setProperty('--tilt-y', `${rotateY}deg`);
    el.style.setProperty('--tilt-z', '5px');
    el.style.setProperty('--tilt-scale', '1.02');
    el.style.setProperty('--glare-x', `${glareX}%`);
    el.style.setProperty('--glare-y', `${glareY}%`);
    el.style.setProperty('--glare-opacity', '1');
  };

  const resetTilt = () => {
    const el = cardRef.current;
    if (!el) return;
    el.classList.remove('is-tilting');
    el.style.setProperty('--tilt-x', '2deg');
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--tilt-z', '0px');
    el.style.setProperty('--tilt-scale', '1');
    el.style.setProperty('--glare-opacity', '0');
  };

  const handlePointerDown = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-scale', '0.975');
    el.style.setProperty('--tilt-z', '0px');
  };

  const handlePointerUp = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-scale', '1.02');
  };

  return (
    <div
      className="tax-card-enter"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className={`tax-card-3d h-full ${className}`}
        data-testid="tax-summary-tilt-card"
      >
        <span className="tax-card-sheen" aria-hidden="true" />
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
};

export const MonthlyGstSummaryCard: React.FC<MonthlyGstSummaryCardProps> = ({
  bills,
  shop,
  lang,
}) => {
  const isHi = lang === 'hi';
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);

  const availableMonths = useMemo(() => getAvailableGstMonths(bills), [bills]);
  const summary = useMemo(
    () => computeMonthlyGstSummary(bills, selectedMonth),
    [bills, selectedMonth]
  );
  const taxComparison = useMemo(() => computeTaxComponentComparison(summary), [summary]);

  const handleExportCsv = () => {
    const csv = buildMonthlyGstCsv(summary, shop);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gst_return_summary_${summary.monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className="glass-panel border border-emerald-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2 animate-card-enter"
      aria-label="Monthly GST Summary and Tax Return Report"
    >
      {/* Header + Month Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800">
        <div>
          <h3 className="text-[18px] font-bold text-white flex items-center gap-2 leading-tight">
            <FileText width={16} height={16} className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>
              {isHi ? 'मासिक GST सारांश व टैक्स रिटर्न' : 'Monthly GST & Tax Return'}
            </span>
          </h3>
          <p className="text-[10px] text-zinc-400">
            {shop.gstin
              ? `GSTIN: ${shop.gstin} • ${isHi ? 'GSTR-1 / 3B सहायक रिपोर्ट' : 'Net CGST, SGST & IGST totals'}`
              : isHi
              ? 'GSTR-1 / 3B हेतु CGST, SGST व IGST कुल गणना'
              : 'Net CGST, SGST & IGST totals from monthly bills'}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || currentMonth)}
            aria-label={isHi ? 'GST रिटर्न माह चुनें' : 'Select GST return month'}
            className="h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono focus:outline-none focus:border-emerald-400"
          />
          {availableMonths.length > 1 && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Quick switch invoice month"
              className="hidden sm:block h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] text-zinc-300 font-mono focus:outline-none"
            >
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {mk}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* 4 Core Net Tax KPIs with 3D Tilt & Staggered Entrance */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tax-card-perspective">
        <TaxReportTiltCard
          delayMs={0}
          className="p-2.5 rounded-xl bg-zinc-900/80 border border-cyan-500/25 hover:border-cyan-400/50"
        >
          <span className="text-[9px] text-zinc-400 uppercase font-semibold block">
            {isHi ? 'कुल CGST' : 'Net CGST'}
          </span>
          <AnimatedCounter
            value={summary.totalCgst}
            durationMs={420}
            className="text-xs sm:text-sm font-black text-cyan-300 font-mono tabular-nums block mt-0.5"
          />
        </TaxReportTiltCard>

        <TaxReportTiltCard
          delayMs={60}
          className="p-2.5 rounded-xl bg-zinc-900/80 border border-purple-500/25 hover:border-purple-400/50"
        >
          <span className="text-[9px] text-zinc-400 uppercase font-semibold block">
            {isHi ? 'कुल SGST' : 'Net SGST'}
          </span>
          <AnimatedCounter
            value={summary.totalSgst}
            durationMs={420}
            className="text-xs sm:text-sm font-black text-purple-300 font-mono tabular-nums block mt-0.5"
          />
        </TaxReportTiltCard>

        <TaxReportTiltCard
          delayMs={120}
          className="p-2.5 rounded-xl bg-zinc-900/80 border border-amber-500/25 hover:border-amber-400/50"
        >
          <span className="text-[9px] text-zinc-400 uppercase font-semibold block">
            {isHi ? 'कुल IGST' : 'Net IGST'}
          </span>
          <AnimatedCounter
            value={summary.totalIgst}
            durationMs={420}
            className="text-xs sm:text-sm font-black text-amber-300 font-mono tabular-nums block mt-0.5"
          />
        </TaxReportTiltCard>

        <TaxReportTiltCard
          delayMs={180}
          className="p-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 hover:border-emerald-400/65"
        >
          <span className="text-[9px] text-emerald-300 uppercase font-bold block">
            {isHi ? 'कुल GST देय' : 'Total GST Tax'}
          </span>
          <AnimatedCounter
            value={summary.netTotalGst}
            durationMs={420}
            className="text-xs sm:text-sm font-black text-emerald-400 font-mono tabular-nums block mt-0.5"
          />
        </TaxReportTiltCard>
      </div>

      {/* Taxable vs Exempt Sales Summary Cards */}
      <div className="grid grid-cols-3 gap-2 text-center text-[11px] tax-card-perspective">
        <TaxReportTiltCard
          delayMs={220}
          maxTiltDeg={5}
          className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 hover:border-zinc-600"
        >
          <span className="text-[9px] text-zinc-400 block uppercase">
            {isHi ? 'कर योग्य बिक्री' : 'Taxable Value'}
          </span>
          <AnimatedCounter
            value={summary.totalTaxableValue}
            durationMs={420}
            className="font-mono tabular-nums font-bold text-white block mt-0.5"
          />
        </TaxReportTiltCard>

        <TaxReportTiltCard
          delayMs={270}
          maxTiltDeg={5}
          className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 hover:border-zinc-600"
        >
          <span className="text-[9px] text-zinc-400 block uppercase">
            {isHi ? 'बिना GST बिक्री' : 'Non-GST Sales'}
          </span>
          <AnimatedCounter
            value={summary.nonGstSales}
            durationMs={420}
            className="font-mono tabular-nums font-bold text-zinc-300 block mt-0.5"
          />
        </TaxReportTiltCard>

        <TaxReportTiltCard
          delayMs={320}
          maxTiltDeg={5}
          className="p-2.5 rounded-xl bg-zinc-950/75 border border-zinc-800 hover:border-cyan-500/40"
        >
          <span className="text-[9px] text-zinc-400 block uppercase">
            {isHi ? 'कुल बिल' : 'Total Gross'}
          </span>
          <span className="font-mono tabular-nums font-bold text-cyan-300 block mt-0.5">
            <AnimatedCounter value={summary.totalGrossSales} durationMs={420} /> ({summary.totalInvoices})
          </span>
        </TaxReportTiltCard>
      </div>

      {/* Visual Breakdown Chart Comparing CGST, SGST, and IGST Totals */}
      <div
        className="rounded-xl bg-zinc-950/75 border border-zinc-800 p-2.5 space-y-2"
        aria-label={isHi ? 'CGST, SGST व IGST तुलना चार्ट' : 'CGST, SGST, and IGST Comparison Chart'}
        data-testid="tax-component-comparison-chart"
      >
        <div className="flex items-center justify-between text-[10px] font-bold text-zinc-300 uppercase">
          <span>
            {isHi ? 'CGST बनाम SGST बनाम IGST तुलना' : 'CGST vs SGST vs IGST Tax Split'}
          </span>
          <span className="font-mono tabular-nums text-emerald-300">
            {formatINR(summary.netTotalGst)}
          </span>
        </div>

        {/* Proportional Tax Split Strip */}
        <div className="h-2.5 w-full rounded-full bg-zinc-900 overflow-hidden flex border border-zinc-800">
          {summary.netTotalGst <= 0 ? (
            <div className="w-full h-full bg-zinc-800/60" />
          ) : (
            taxComparison.map((comp) => {
              if (comp.amount <= 0) return null;
              const segColor =
                comp.key === 'CGST'
                  ? 'bg-sky-400'
                  : comp.key === 'SGST'
                  ? 'bg-purple-400'
                  : 'bg-amber-400';
              return (
                <div
                  key={comp.key}
                  className={`h-full ${segColor} transition-all duration-300`}
                  style={{ width: `${Math.max(2, comp.sharePercent)}%` }}
                  title={`${comp.key}: ${formatINR(comp.amount)} (${comp.sharePercent}%)`}
                />
              );
            })
          )}
        </div>

        {/* Individual CGST / SGST / IGST Comparative Bars */}
        <div className="space-y-1.5">
          {taxComparison.map((comp) => {
            const palette =
              comp.key === 'CGST'
                ? {
                    bar: 'from-sky-400 to-cyan-500',
                    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
                    sub: isHi ? 'केंद्रीय कर (राज्य के भीतर)' : 'Central GST (Intra-State)',
                  }
                : comp.key === 'SGST'
                ? {
                    bar: 'from-purple-400 to-fuchsia-500',
                    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
                    sub: isHi ? 'राज्य कर (राज्य के भीतर)' : 'State GST (Intra-State)',
                  }
                : {
                    bar: 'from-amber-400 to-orange-500',
                    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
                    sub: isHi ? 'एकीकृत कर (अंतर-राज्यीय)' : 'Integrated GST (Inter-State)',
                  };

            return (
              <div key={comp.key} className="space-y-0.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded border font-mono font-bold text-[10px] ${palette.badge}`}
                    >
                      {comp.key}
                    </span>
                    <span className="text-[10px] text-zinc-400 truncate">{palette.sub}</span>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-white flex items-center gap-1.5 flex-shrink-0">
                    <span>{formatINR(comp.amount)}</span>
                    <span className="text-[10px] text-zinc-400 w-11 text-right">
                      {comp.sharePercent}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${palette.bar} transition-all duration-300`}
                    style={{ width: `${comp.relativeBarPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Visual Breakdown Chart of Sales by GST Slab (0%, 5%, 12%, 18%, 28%) */}
      <div
        className="rounded-xl bg-zinc-950/75 border border-zinc-800 p-2.5 space-y-2"
        aria-label={isHi ? 'GST स्लैब के अनुसार बिक्री चार्ट' : 'Sales Breakdown Chart by GST Slab'}
      >
        <div className="flex items-center justify-between text-[10px] font-bold text-zinc-300 uppercase">
          <span>{isHi ? 'GST स्लैब अनुसार बिक्री (0% – 28%)' : 'Sales by GST Slab (0% – 28%)'}</span>
          <span className="font-mono text-zinc-400">{formatINR(summary.totalGrossSales)}</span>
        </div>

        {/* Proportional Stacked Share Strip */}
        <div className="h-2.5 w-full rounded-full bg-zinc-900 overflow-hidden flex border border-zinc-800">
          {summary.totalGrossSales === 0 ? (
            <div className="w-full h-full bg-zinc-800/60" />
          ) : (
            summary.slabChart.map((pt) => {
              if (pt.salesTotal <= 0) return null;
              const barColor =
                pt.rate === 0
                  ? 'bg-zinc-400'
                  : pt.rate === 5
                  ? 'bg-emerald-400'
                  : pt.rate === 12
                  ? 'bg-cyan-400'
                  : pt.rate === 18
                  ? 'bg-purple-400'
                  : 'bg-amber-400';
              return (
                <div
                  key={pt.rate}
                  className={`h-full ${barColor} transition-all duration-300`}
                  style={{ width: `${Math.max(2, pt.sharePercent)}%` }}
                  title={`${pt.rate}% GST: ${formatINR(pt.salesTotal)} (${pt.sharePercent}%)`}
                />
              );
            })
          )}
        </div>

        {/* Individual 0%, 5%, 12%, 18%, 28% Horizontal Visual Bars */}
        <div className="space-y-1.5">
          {(() => {
            const maxSlabSales = Math.max(1, ...summary.slabChart.map((s) => s.salesTotal));
            const colorMap: Record<number, { bar: string; badge: string }> = {
              0: { bar: 'from-zinc-400 to-zinc-500', badge: 'bg-zinc-800 text-zinc-200 border-zinc-600/50' },
              5: { bar: 'from-emerald-400 to-teal-500', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
              12: { bar: 'from-cyan-400 to-sky-500', badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35' },
              18: { bar: 'from-purple-400 to-fuchsia-500', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/35' },
              28: { bar: 'from-amber-400 to-orange-500', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35' },
            };
            return summary.slabChart.map((pt) => {
              const widthPct = pt.salesTotal > 0 ? Math.max(4, Math.round((pt.salesTotal / maxSlabSales) * 100)) : 0;
              const palette = colorMap[pt.rate];
              return (
                <div key={pt.rate} className="space-y-0.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded border font-mono font-bold text-[10px] ${palette.badge}`}>
                        {pt.rate}%
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono truncate">
                        {pt.rate === 0
                          ? isHi
                            ? 'कर-मुक्त'
                            : 'Exempt'
                          : `${isHi ? 'टैक्स' : 'Tax'} ${formatINR(pt.totalTax)}`}
                        {' • '}
                        {pt.invoiceCount} {isHi ? 'बिल' : 'inv'}
                      </span>
                    </div>
                    <div className="font-mono font-bold text-white flex items-center gap-1.5 flex-shrink-0">
                      <span>{formatINR(pt.salesTotal)}</span>
                      <span className="text-[10px] text-zinc-400 w-10 text-right">{pt.sharePercent}%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${palette.bar} transition-all duration-300`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* GST Slab-wise Breakdown Table */}
      <div className="rounded-xl bg-zinc-950/70 border border-zinc-800 overflow-hidden">
        <div className="px-2.5 py-1.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between text-[10px] font-bold text-zinc-300 uppercase">
          <span>{isHi ? 'GST स्लैब विवरण' : 'Tax Slab Breakdown'}</span>
          <span className="font-mono text-zinc-400">
            {summary.gstInvoicesCount} {isHi ? 'GST बिल' : 'GST Bills'}
          </span>
        </div>

        {summary.slabs.length === 0 ? (
          <p className="py-3 px-2 text-center text-[11px] text-zinc-500">
            {isHi
              ? `${summary.monthKey} के लिए कोई GST चालान दर्ज नहीं है।`
              : `No GST invoices recorded for ${summary.monthKey}.`}
          </p>
        ) : (
          <div className="divide-y divide-zinc-800/80 text-[11px] font-mono">
            {summary.slabs.map((slab) => (
              <div
                key={slab.rate}
                className="px-2.5 py-1.5 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold text-[10px]">
                    {slab.rate}% GST
                  </span>
                  <span className="text-[10px] text-zinc-400 ml-1.5">
                    ({slab.invoiceCount} {isHi ? 'बिल • कर आधार' : 'inv • Base'} {formatINR(slab.taxableValue)})
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-white font-bold block">{formatINR(slab.totalTax)}</span>
                  <span className="text-[9px] text-zinc-400">
                    C:{slab.cgst} S:{slab.sgst} I:{slab.igst}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export & Print Return Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExportCsv}
          className="btn-3d-pill h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <FileSpreadsheet width={16} height={16} className="w-4 h-4" />
          {isHi ? 'GST रिटर्न CSV' : 'Export GST CSV'}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="btn-3d-pill h-9 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs flex items-center justify-center gap-1.5 border border-zinc-600"
        >
          <Printer width={16} height={16} className="w-4 h-4" />
          {isHi ? 'रिटर्न प्रिंट' : 'Print Return'}
        </button>
      </div>
    </section>
  );
};
