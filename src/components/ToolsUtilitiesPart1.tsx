import React, { useState } from 'react';
import {
  Store,
  Percent,
  Scale,
  Landmark,
  AlertTriangle,
  Package,
  Send,
  Plus,
  Trash2,
  Receipt,
} from 'lucide-react';
import {
  Bill,
  CashbookEntry,
  CatalogItem,
  KhataTransaction,
  Language,
  ShopProfile,
} from '../types';
import { formatINR } from '../utils/billing';
import {
  calculateLooseWeightPrice,
  calculateMarginMarkup,
  calculateVyajOrEmi,
  computeTodayGallaSummary,
} from '../utils/businessTools';

interface ToolsUtilitiesPart1Props {
  bills: Bill[];
  transactions: KhataTransaction[];
  cashbook: CashbookEntry[];
  catalog: CatalogItem[];
  shop: ShopProfile;
  lang: Language;
  onAddCatalogItem: (item: Omit<CatalogItem, 'id'>) => void;
  onUpdateCatalogStock: (id: string, delta: number) => void;
  onDeleteCatalogItem: (id: string) => void;
  onInsertSkuToBill: (item: CatalogItem) => void;
}

export const ToolsUtilitiesPart1: React.FC<ToolsUtilitiesPart1Props> = ({
  bills,
  transactions,
  cashbook,
  catalog,
  shop,
  lang,
  onAddCatalogItem,
  onUpdateCatalogStock,
  onDeleteCatalogItem,
  onInsertSkuToBill,
}) => {
  const isHi = lang === 'hi';

  // 1. Galla Close Summary
  const galla = computeTodayGallaSummary(bills, transactions, cashbook);

  const handleShareGallaWhatsApp = () => {
    const shopTitle = shop.shopName || 'BillBook Store';
    const text = `📊 *${shopTitle} - Daily Galla Close (${galla.date})*\n• Cash Sales: ${formatINR(
      galla.cashSales
    )}\n• UPI Sales: ${formatINR(galla.upiSales)}\n• New Udhaar: ${formatINR(
      galla.newUdhaar
    )}\n• Collected Udhaar: ${formatINR(
      galla.collectedUdhaar
    )}\n• Cashbook Net: ${formatINR(
      galla.cashbookIn - galla.cashbookOut
    )}\n------------------\n*Net Galla Cash: ${formatINR(galla.netGallaCash)}*`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // 2. Margin, Markup & Net Profit Calculator
  const [costPrice, setCostPrice] = useState('400');
  const [sellPrice, setSellPrice] = useState('550');
  const [discPct, setDiscPct] = useState('5');
  const [marginGst, setMarginGst] = useState('12');
  const [gstInclusive, setGstInclusive] = useState(true);

  const marginResult = calculateMarginMarkup(
    parseFloat(costPrice) || 0,
    parseFloat(sellPrice) || 0,
    parseFloat(discPct) || 0,
    parseFloat(marginGst) || 0,
    gstInclusive
  );

  // 3. Loose Weight & Unit Price Converter
  const [unitType, setUnitType] = useState<'kg' | 'liter' | 'dozen'>('kg');
  const [baseRate, setBaseRate] = useState('120');
  const [targetQty, setTargetQty] = useState('250');

  const looseResult = calculateLooseWeightPrice(
    parseFloat(baseRate) || 0,
    unitType,
    parseFloat(targetQty) || 0
  );

  // 4. Vyaj & EMI Interest Calculator
  const [vyajPrincipal, setVyajPrincipal] = useState('10000');
  const [vyajRate, setVyajRate] = useState('2');
  const [vyajMonths, setVyajMonths] = useState('6');
  const [vyajRateMode, setVyajRateMode] = useState<'monthly_saikda' | 'annual_percent'>('monthly_saikda');
  const [vyajType, setVyajType] = useState<'simple' | 'compound' | 'emi'>('simple');

  const vyajResult = calculateVyajOrEmi(
    parseFloat(vyajPrincipal) || 0,
    parseFloat(vyajRate) || 0,
    parseFloat(vyajMonths) || 1,
    vyajRateMode,
    vyajType
  );

  // 5 & 6. Inventory / Low-Stock & Quick SKU Catalog Forms
  const [newSkuName, setNewSkuName] = useState('');
  const [newSkuRate, setNewSkuRate] = useState('');
  const [newSkuUnit, setNewSkuUnit] = useState('pcs');
  const [newSkuGst, setNewSkuGst] = useState('0');
  const [newSkuStock, setNewSkuStock] = useState('20');
  const [newSkuMin, setNewSkuMin] = useState('5');

  const lowStockItems = catalog.filter((item) => item.stockQty <= item.minThreshold);

  const handleCreateSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkuName.trim()) return;
    onAddCatalogItem({
      name: newSkuName.trim(),
      unit: newSkuUnit,
      rate: parseFloat(newSkuRate) || 0,
      gstRate: parseFloat(newSkuGst) || 0,
      stockQty: Math.max(0, parseFloat(newSkuStock) || 0),
      minThreshold: Math.max(0, parseFloat(newSkuMin) || 0),
    });
    setNewSkuName('');
    setNewSkuRate('');
  };

  const handleSendReorderWhatsApp = () => {
    const itemsToOrder = lowStockItems.length > 0 ? lowStockItems : catalog;
    if (itemsToOrder.length === 0) return;
    const lines = itemsToOrder
      .map(
        (i, idx) =>
          `${idx + 1}. ${i.name} — Current: ${i.stockQty} ${i.unit} (Min: ${i.minThreshold})`
      )
      .join('\n');
    const msg = `📦 *Purchase Order / Stock Reorder*\n${
      shop.shopName ? `From: *${shop.shopName}*\n` : ''
    }\n${lines}\n\nPlease confirm availability & dispatch.`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-2">
      {/* 1. TODAY'S GALLA CLOSE SUMMARY */}
      <section className="glass-panel border border-emerald-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Store width={16} height={16} className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '1. आज का गल्ला क्लोज़ रिपोर्ट' : "1. Today's Galla Close Summary"}
              </h3>
              <p className="text-[10px] text-zinc-400">{galla.date}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleShareGallaWhatsApp}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center gap-1"
          >
            <Send width={16} height={16} className="w-3 h-3" />
            WhatsApp
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-[9px] text-zinc-400 uppercase block">Cash Sales</span>
            <span className="text-xs font-black text-emerald-400 font-mono">
              {formatINR(galla.cashSales)}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-[9px] text-zinc-400 uppercase block">UPI Sales</span>
            <span className="text-xs font-black text-cyan-400 font-mono">
              {formatINR(galla.upiSales)}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-[9px] text-zinc-400 uppercase block">New Udhaar</span>
            <span className="text-xs font-black text-amber-400 font-mono">
              {formatINR(galla.newUdhaar)}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-[9px] text-zinc-400 uppercase block">Udhaar Got</span>
            <span className="text-xs font-black text-purple-400 font-mono">
              {formatINR(galla.collectedUdhaar)}
            </span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-zinc-950/75 border border-emerald-500/25 flex items-center justify-between text-xs">
          <span className="text-zinc-300 font-medium">
            {isHi ? 'नेट कैश गल्ला (Cash + Vasool - Kharch):' : 'Net Galla Cash in Drawer:'}
          </span>
          <span className="text-sm font-black text-emerald-400 font-mono">
            {formatINR(galla.netGallaCash)}
          </span>
        </div>
      </section>

      {/* 2. MARGIN, MARKUP & NET PROFIT CALCULATOR */}
      <section className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Percent width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs sm:text-sm font-bold text-white">
              {isHi ? '2. मार्जिन, मार्कअप व शुद्ध लाभ' : '2. Margin, Markup & Net Profit'}
            </h3>
          </div>
          <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[10px]">
            <button
              type="button"
              onClick={() => setGstInclusive(true)}
              className={`px-2 py-0.5 rounded font-semibold ${
                gstInclusive ? 'bg-cyan-600 text-white' : 'text-zinc-400'
              }`}
            >
              GST Incl.
            </button>
            <button
              type="button"
              onClick={() => setGstInclusive(false)}
              className={`px-2 py-0.5 rounded font-semibold ${
                !gstInclusive ? 'bg-cyan-600 text-white' : 'text-zinc-400'
              }`}
            >
              GST Excl.
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">Cost Price (₹)</label>
            <input
              type="number"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">Selling Price (₹)</label>
            <input
              type="number"
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">Discount (%)</label>
            <input
              type="number"
              value={discPct}
              onChange={(e) => setDiscPct(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">GST (%)</label>
            <input
              type="number"
              value={marginGst}
              onChange={(e) => setMarginGst(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-center">
          <div>
            <span className="text-[9px] text-zinc-400 block">Net Profit</span>
            <span
              className={`text-xs font-black font-mono ${
                marginResult.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatINR(marginResult.netProfit)}
            </span>
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 block">Margin %</span>
            <span className="text-xs font-black font-mono text-cyan-300">
              {marginResult.marginPercent}%
            </span>
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 block">Markup %</span>
            <span className="text-xs font-black font-mono text-amber-300">
              {marginResult.markupPercent}%
            </span>
          </div>
        </div>
      </section>

      {/* 3. LOOSE WEIGHT & UNIT PRICE CONVERTER */}
      <section className="glass-panel border border-purple-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Scale width={16} height={16} className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs sm:text-sm font-bold text-white">
              {isHi ? '3. खुला वज़न व यूनिट रेट कन्वर्टर' : '3. Loose Weight & Unit Price Converter'}
            </h3>
          </div>
          <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[10px]">
            {(['kg', 'liter', 'dozen'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => {
                  setUnitType(u);
                  setTargetQty(u === 'dozen' ? '6' : '250');
                }}
                className={`px-2 py-0.5 rounded font-semibold uppercase ${
                  unitType === u ? 'bg-purple-600 text-white' : 'text-zinc-400'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Rate per {unitType} (₹)
            </label>
            <input
              type="number"
              value={baseRate}
              onChange={(e) => setBaseRate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Quantity ({looseResult.subUnitLabel})
            </label>
            <input
              type="number"
              value={targetQty}
              onChange={(e) => setTargetQty(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(unitType === 'dozen' ? [1, 3, 6, 9, 12] : [50, 100, 250, 500, 750]).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setTargetQty(String(q))}
              className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-zinc-300"
            >
              {q} {looseResult.subUnitLabel}
            </button>
          ))}
        </div>

        <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-purple-500/25 flex items-center justify-between text-xs">
          <span className="text-zinc-400">
            {targetQty || 0} {looseResult.subUnitLabel} @ ₹{baseRate || 0}/{unitType}:
          </span>
          <span className="text-sm font-black text-purple-300 font-mono">
            {formatINR(looseResult.priceForQty)}
          </span>
        </div>
      </section>

      {/* 4. VYAJ & EMI INTEREST CALCULATOR */}
      <section className="glass-panel border border-amber-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Landmark width={16} height={16} className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs sm:text-sm font-bold text-white">
              {isHi ? '4. देसी ब्याज (सैकड़ा) व बैंक EMI' : '4. Vyaj & EMI Interest Calculator'}
            </h3>
          </div>
          <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[10px]">
            <button
              type="button"
              onClick={() => setVyajRateMode('monthly_saikda')}
              className={`px-2 py-0.5 rounded font-semibold ${
                vyajRateMode === 'monthly_saikda' ? 'bg-amber-600 text-white' : 'text-zinc-400'
              }`}
            >
              ₹/100 Monthly
            </button>
            <button
              type="button"
              onClick={() => setVyajRateMode('annual_percent')}
              className={`px-2 py-0.5 rounded font-semibold ${
                vyajRateMode === 'annual_percent' ? 'bg-amber-600 text-white' : 'text-zinc-400'
              }`}
            >
              % Annual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">Principal (₹)</label>
            <input
              type="number"
              value={vyajPrincipal}
              onChange={(e) => setVyajPrincipal(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              {vyajRateMode === 'monthly_saikda' ? '₹ / ₹100 / mo' : 'Annual %'}
            </label>
            <input
              type="number"
              step="0.1"
              value={vyajRate}
              onChange={(e) => setVyajRate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">Months</label>
            <input
              type="number"
              min="1"
              value={vyajMonths}
              onChange={(e) => setVyajMonths(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="flex gap-1.5 text-[11px]">
          {(
            [
              { id: 'simple', label: 'Simple Interest' },
              { id: 'compound', label: 'Compound' },
              { id: 'emi', label: 'Bank EMI' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setVyajType(t.id)}
              className={`flex-1 py-1 rounded-lg font-semibold border ${
                vyajType === t.id
                  ? 'bg-amber-500/25 text-amber-300 border-amber-500/40'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-center">
          <div>
            <span className="text-[9px] text-zinc-400 block">Total Interest</span>
            <span className="text-xs font-black font-mono text-amber-400">
              {formatINR(vyajResult.totalInterest)}
            </span>
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 block">Total Payable</span>
            <span className="text-xs font-black font-mono text-white">
              {formatINR(vyajResult.totalPayable)}
            </span>
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 block">Monthly EMI</span>
            <span className="text-xs font-black font-mono text-cyan-300">
              {formatINR(vyajResult.monthlyEmi)}
            </span>
          </div>
        </div>
      </section>

      {/* 5. LOW-STOCK ALERT & REORDER LIST */}
      <section className="glass-panel border border-rose-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <AlertTriangle width={16} height={16} className="w-4 h-4 text-rose-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '5. स्टॉक अलर्ट व रीऑर्डर लिस्ट' : '5. Low-Stock Alert & Reorder List'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? 'बिल बनने पर स्टॉक स्वतः घटता है' : 'Auto-deducts stock when bills are saved'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSendReorderWhatsApp}
            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] flex items-center gap-1"
          >
            <Send width={16} height={16} className="w-3 h-3" />
            Order PO
          </button>
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {catalog.length === 0 ? (
            <p className="text-[11px] text-zinc-500 text-center py-2">
              {isHi ? 'नीचे SKU कैटलॉग में आइटम जोड़ें।' : 'Add items in Saved Rate List (#6) below to track stock.'}
            </p>
          ) : (
            catalog.map((item) => {
              const isLow = item.stockQty <= item.minThreshold;
              return (
                <div
                  key={item.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    isLow
                      ? 'bg-rose-950/35 border-rose-500/40'
                      : 'bg-zinc-900/70 border-zinc-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white">{item.name}</span>
                      {isLow && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-300 border border-rose-500/40 font-bold">
                          LOW STOCK
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      Stock: {item.stockQty} {item.unit} • Min: {item.minThreshold}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateCatalogStock(item.id, -1)}
                      className="w-6 h-6 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs"
                      aria-label={`Decrease stock for ${item.name}`}
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateCatalogStock(item.id, 1)}
                      className="w-6 h-6 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs"
                      aria-label={`Increase stock for ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 6. SAVED RATE LIST / QUICK SKU CATALOG */}
      <section className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Package width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '6. सेव्ड रेट लिस्ट / SKU कैटलॉग' : '6. Saved Rate List / Quick SKU Catalog'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? '1-टैप में बिल में आइटम डालें' : 'Save items & insert into Bills in 1 tap'}
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-mono">
            {catalog.length}
          </span>
        </div>

        <form onSubmit={handleCreateSku} className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            <input
              type="text"
              value={newSkuName}
              onChange={(e) => setNewSkuName(e.target.value)}
              placeholder={isHi ? 'आइटम नाम *' : 'Item Name *'}
              className="h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
            />
            <input
              type="number"
              value={newSkuRate}
              onChange={(e) => setNewSkuRate(e.target.value)}
              placeholder="Rate ₹ *"
              className="h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
            <select
              value={newSkuUnit}
              onChange={(e) => setNewSkuUnit(e.target.value)}
              aria-label="SKU unit"
              className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
            >
              <option value="pcs">pcs</option>
              <option value="kg">kg</option>
              <option value="ltr">ltr</option>
              <option value="box">box</option>
            </select>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <div>
              <span className="text-[9px] text-zinc-500 block">GST %</span>
              <input
                type="number"
                value={newSkuGst}
                onChange={(e) => setNewSkuGst(e.target.value)}
                className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
              />
            </div>
            <div>
              <span className="text-[9px] text-zinc-500 block">Stock Qty</span>
              <input
                type="number"
                value={newSkuStock}
                onChange={(e) => setNewSkuStock(e.target.value)}
                className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
              />
            </div>
            <div>
              <span className="text-[9px] text-zinc-500 block">Min Alert</span>
              <input
                type="number"
                value={newSkuMin}
                onChange={(e) => setNewSkuMin(e.target.value)}
                className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
              />
            </div>
            <button
              type="submit"
              className="mt-3.5 h-9 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1"
            >
              <Plus width={16} height={16} className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        </form>

        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {catalog.map((sku) => (
            <div
              key={sku.id}
              className="p-2 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between gap-2 text-xs"
            >
              <div>
                <span className="font-bold text-white block">{sku.name}</span>
                <span className="text-[10px] text-zinc-400 font-mono">
                  ₹{sku.rate}/{sku.unit} • GST {sku.gstRate}% • Stock: {sku.stockQty}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onInsertSkuToBill(sku)}
                  className="px-2 py-1 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 border border-cyan-500/40 font-bold text-[10px] flex items-center gap-1"
                >
                  <Receipt width={16} height={16} className="w-3 h-3" />
                  + Bill
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCatalogItem(sku.id)}
                  className="p-1 text-zinc-500 hover:text-rose-400"
                  aria-label={`Delete SKU ${sku.name}`}
                >
                  <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
