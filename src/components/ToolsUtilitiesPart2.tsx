import React, { useState } from 'react';
import {
  Tag,
  Printer,
  Split,
  Users,
  MessageSquare,
  Download,
  Copy,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bill,
  ExpenseEntry,
  Language,
  ShopProfile,
  StaffMember,
} from '../types';
import { formatINR, generateInvoiceNumber } from '../utils/billing';
import {
  calculateComboComparison,
  calculateSplitPayment,
  renderThermalReceiptToDataUrl,
} from '../utils/businessTools';
import { ExpenseKharchaCard } from './ExpenseKharchaCard';
import { UpiQrImage } from './UpiQrImage';

interface ToolsUtilitiesPart2Props {
  bills: Bill[];
  shop: ShopProfile;
  staff: StaffMember[];
  expenses: ExpenseEntry[];
  lang: Language;
  onAddStaff: (name: string, role: string, dailyWage: number) => void;
  onMarkAttendance: (staffId: string, date: string, status: 'P' | 'H' | 'A') => void;
  onAddKharchi: (staffId: string, amount: number, note: string) => void;
  onDeleteStaff: (staffId: string) => void;
  onAddExpense: (entry: Omit<ExpenseEntry, 'id' | 'createdAt'>) => void;
  onDeleteExpense: (id: string) => void;
}

export const ToolsUtilitiesPart2: React.FC<ToolsUtilitiesPart2Props> = ({
  bills,
  shop,
  staff,
  expenses,
  lang,
  onAddStaff,
  onMarkAttendance,
  onAddKharchi,
  onDeleteStaff,
  onAddExpense,
  onDeleteExpense,
}) => {
  const isHi = lang === 'hi';
  const today = new Date().toISOString().split('T')[0];

  // 7. Discount & Combo Offer Calculator
  const [unitMrp, setUnitMrp] = useState('150');
  const [buyQty, setBuyQty] = useState('2');
  const [freeQty, setFreeQty] = useState('1');
  const [flatOff, setFlatOff] = useState('100');
  const [percentOff, setPercentOff] = useState('25');

  const combo = calculateComboComparison(
    parseFloat(unitMrp) || 0,
    parseFloat(buyQty) || 1,
    parseFloat(freeQty) || 0,
    parseFloat(flatOff) || 0,
    parseFloat(percentOff) || 0
  );

  // 8. Thermal 58mm / 80mm & A4 Invoice Previewer
  const [printLayout, setPrintLayout] = useState<'58mm' | '80mm' | 'a4'>('58mm');
  const previewBill: Bill = bills[0] || {
    id: 'preview',
    invoiceNumber: generateInvoiceNumber(0, shop.invoicePrefix),
    date: today,
    customerName: 'Sample Customer',
    customerPhone: '',
    items: [
      { id: '1', name: 'Sample Item', unit: 'pcs', qty: 2, rate: 120, discountPercent: 0, amount: 240 },
    ],
    subtotal: 240,
    discountTotal: 0,
    taxType: 'GST',
    taxRate: 5,
    cgst: 6,
    sgst: 6,
    igst: 0,
    totalAmount: 252,
    paymentStatus: 'Cash',
    createdAt: Date.now(),
  };

  const handleDownloadThermalPNG = () => {
    const widthMm: 58 | 80 = printLayout === '80mm' ? 80 : 58;
    const dataUrl = renderThermalReceiptToDataUrl(previewBill, shop, widthMm);
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${previewBill.invoiceNumber}_${widthMm}mm.png`;
    a.click();
  };

  // 9. Split Bill & Group Payment Calculator
  const [splitTotal, setSplitTotal] = useState('1200');
  const [splitCash, setSplitCash] = useState('500');
  const [splitUpi, setSplitUpi] = useState('450');
  const [splitPeople, setSplitPeople] = useState('3');

  const splitRes = calculateSplitPayment(
    parseFloat(splitTotal) || 0,
    parseFloat(splitCash) || 0,
    parseFloat(splitUpi) || 0,
    parseFloat(splitPeople) || 1
  );

  // 10. Shop Staff Attendance & Kharchi Log
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('Helper');
  const [staffWage, setStaffWage] = useState('400');
  const [kharchiInputs, setKharchiInputs] = useState<Record<string, string>>({});

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;
    onAddStaff(staffName.trim(), staffRole.trim() || 'Staff', parseFloat(staffWage) || 0);
    setStaffName('');
  };

  // 12. Payment Message & Polite Follow-Up Templates
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const shopDisplay = shop.shopName || 'Our Shop';
  const templates = [
    {
      title: isHi ? 'विनम्र बकाया याद (Hindi)' : 'Polite Due Reminder (Hindi)',
      text: `नमस्ते जी 🙏, ${shopDisplay} से विनम्र निवेदन है कि कृपया अपने खाते की बकाया राशि सुविधानुसार शीघ्र जमा करवा दें। धन्यवाद!`,
    },
    {
      title: isHi ? 'सभ्य तगादा (English)' : 'Polite Follow-Up (English)',
      text: `Dear Customer, a gentle reminder from ${shopDisplay} regarding your pending invoice balance. Kindly pay via UPI ${
        shop.upiId || ''
      } at your convenience. Thank you!`,
    },
    {
      title: isHi ? 'भुगतान धन्यवाद (Thank You)' : 'Payment Thank-You Note',
      text: `🙏 Thank you for your prompt payment at ${shopDisplay}! We appreciate your trust and look forward to serving you again.`,
    },
  ];

  const handleCopyTemplate = (idx: number, txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  return (
    <div className="space-y-2">
      {/* 7. DISCOUNT & COMBO OFFER CALCULATOR */}
      <section className="glass-panel border border-pink-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
          <Tag width={16} height={16} className="w-4 h-4 text-pink-400" />
          <h3 className="text-xs sm:text-sm font-bold text-white">
            {isHi ? '7. डिस्काउंट व कॉम्बो ऑफर तुलना' : '7. Discount & Combo Offer Calculator'}
          </h3>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          <div>
            <label className="text-[9px] text-zinc-400 block">Unit MRP ₹</label>
            <input
              type="number"
              value={unitMrp}
              onChange={(e) => setUnitMrp(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[9px] text-zinc-400 block">Buy Qty</label>
            <input
              type="number"
              min="1"
              value={buyQty}
              onChange={(e) => setBuyQty(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[9px] text-zinc-400 block">Get Free</label>
            <input
              type="number"
              min="0"
              value={freeQty}
              onChange={(e) => setFreeQty(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[9px] text-zinc-400 block">Flat ₹ Off</label>
            <input
              type="number"
              value={flatOff}
              onChange={(e) => setFlatOff(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[9px] text-zinc-400 block">% Off</label>
            <input
              type="number"
              value={percentOff}
              onChange={(e) => setPercentOff(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-center text-xs">
          <div className={combo.bestOffer === 'BOGO' ? 'text-emerald-400 font-bold' : ''}>
            <span className="text-[9px] text-zinc-400 block">
              Buy {buyQty} Get {freeQty} ({combo.bogoSavingsPercent}% off)
            </span>
            <span className="font-mono font-black">{formatINR(combo.bogoTotal)}</span>
          </div>
          <div className={combo.bestOffer === 'FLAT' ? 'text-emerald-400 font-bold' : ''}>
            <span className="text-[9px] text-zinc-400 block">Flat ₹{flatOff} Off</span>
            <span className="font-mono font-black">{formatINR(combo.flatOffTotal)}</span>
          </div>
          <div className={combo.bestOffer === 'PERCENT' ? 'text-emerald-400 font-bold' : ''}>
            <span className="text-[9px] text-zinc-400 block">{percentOff}% Off</span>
            <span className="font-mono font-black">{formatINR(combo.percentOffTotal)}</span>
          </div>
        </div>
      </section>

      {/* 8. THERMAL 58MM / 80MM / A4 RECEIPT PREVIEWER */}
      <section className="glass-panel specular-card border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Printer width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs sm:text-sm font-bold text-white">
              {isHi ? '8. थर्मल 58mm / 80mm व A4 रसीद प्रीव्यूअर' : '8. Thermal 58mm / 80mm & A4 Invoice Previewer'}
            </h3>
          </div>
          <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[10px]">
            <button
              type="button"
              onClick={() => setPrintLayout('58mm')}
              className={`px-2 py-0.5 rounded font-semibold transition ${
                printLayout === '58mm' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              58mm
            </button>
            <button
              type="button"
              onClick={() => setPrintLayout('80mm')}
              className={`px-2 py-0.5 rounded font-semibold transition ${
                printLayout === '80mm' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              80mm / 3-Inch
            </button>
            <button
              type="button"
              onClick={() => setPrintLayout('a4')}
              className={`px-2 py-0.5 rounded font-semibold transition ${
                printLayout === 'a4' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              A4 Invoice
            </button>
          </div>
        </div>

        <div className="flex justify-center py-1">
          {printLayout !== 'a4' ? (
            <div
              className={`printable-area ${
                printLayout === '58mm'
                  ? 'print-mode-thermal-58 w-[224px]'
                  : 'print-mode-thermal-80 w-[300px]'
              } bg-white text-black font-mono tabular-nums text-[11px] p-3 rounded-lg border border-zinc-400 thermal-paper-3d`}
            >
              <div className="text-center border-b border-dashed border-zinc-400 pb-1.5 space-y-0.5">
                <strong className="uppercase block text-xs">{shop.shopName || 'BILLBOOK STORE'}</strong>
                {shop.ownerName && <span className="text-[9px] text-zinc-600 block">Prop: {shop.ownerName}</span>}
                {shop.address && <span className="text-[9px] text-zinc-600 block">{shop.address}</span>}
                {shop.phone && <span className="text-[9px] text-zinc-600 block">Tel: {shop.phone}</span>}
                {shop.gstin && <span className="text-[9px] font-bold block">GSTIN: {shop.gstin}</span>}
                <span className="text-[9px] text-zinc-600 block pt-0.5">
                  {previewBill.invoiceNumber} • {previewBill.date}
                </span>
              </div>
              <div className="py-1.5 border-b border-dashed border-zinc-400 space-y-0.5">
                {previewBill.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="truncate pr-2">
                      {it.name} x{it.qty}
                      {it.unit ? ` ${it.unit}` : ''}
                    </span>
                    <span className="tabular-nums">₹{it.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="py-1.5 border-b border-dashed border-zinc-400 space-y-0.5 text-[10px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="tabular-nums">{formatINR(previewBill.subtotal)}</span>
                </div>
                {previewBill.discountTotal > 0 && (
                  <div className="flex justify-between text-zinc-700">
                    <span>Discount:</span>
                    <span className="tabular-nums">-{formatINR(previewBill.discountTotal)}</span>
                  </div>
                )}
                {previewBill.taxType === 'GST' && (
                  <div className="flex justify-between">
                    <span>CGST + SGST ({previewBill.taxRate}%):</span>
                    <span className="tabular-nums">{formatINR(previewBill.cgst + previewBill.sgst)}</span>
                  </div>
                )}
                {previewBill.taxType === 'IGST' && (
                  <div className="flex justify-between">
                    <span>IGST ({previewBill.taxRate}%):</span>
                    <span className="tabular-nums">{formatINR(previewBill.igst)}</span>
                  </div>
                )}
              </div>
              <div className="pt-1.5 flex justify-between font-bold text-xs border-b border-dashed border-zinc-400 pb-1.5">
                <span>TOTAL:</span>
                <span className="tabular-nums">{formatINR(previewBill.totalAmount)}</span>
              </div>

              <div className="pt-1.5 text-center space-y-1 text-[9px] text-zinc-700">
                {shop.upiId && (
                  <div className="flex flex-col items-center gap-0.5">
                    <UpiQrImage
                      upiId={shop.upiId}
                      shopName={shop.shopName}
                      amount={previewBill.totalAmount}
                      invoiceNo={previewBill.invoiceNumber}
                      size={printLayout === '58mm' ? 62 : 74}
                    />
                    <span>UPI: {shop.upiId}</span>
                  </div>
                )}
                {shop.termsAndConditions && (
                  <p className="text-[8px] text-zinc-600 whitespace-pre-line">{shop.termsAndConditions}</p>
                )}
                <p className="pt-1 font-semibold">Auth. Signatory: _______________</p>
              </div>
            </div>
          ) : (
            <div className="printable-area print-mode-a4 w-full bg-white text-black p-4 rounded-xl border border-zinc-300 text-xs tabular-nums space-y-3">
              <div className="flex justify-between items-start border-b-2 border-zinc-900 pb-2.5 gap-2">
                <div>
                  <h4 className="text-base font-black uppercase text-zinc-900">
                    {shop.shopName || 'BILLBOOK STORE'}
                  </h4>
                  {shop.ownerName && <p className="text-[11px] text-zinc-700">Prop: {shop.ownerName}</p>}
                  {shop.address && <p className="text-[11px] text-zinc-600">{shop.address}</p>}
                  {shop.phone && <p className="text-[11px] text-zinc-600">Tel: {shop.phone}</p>}
                  {shop.gstin && <p className="font-mono font-bold text-[11px]">GSTIN: {shop.gstin}</p>}
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded bg-zinc-900 text-white font-bold text-[10px] uppercase">
                    TAX INVOICE
                  </span>
                  <p className="font-mono font-bold mt-1">#{previewBill.invoiceNumber}</p>
                  <p className="text-[11px] text-zinc-600">Date: {previewBill.date}</p>
                </div>
              </div>

              <div className="flex justify-between text-[11px] border-b border-zinc-200 pb-2">
                <div>
                  <span className="text-[9px] uppercase font-bold text-zinc-500 block">Billed To</span>
                  <strong className="text-zinc-900">{previewBill.customerName || 'Cash Customer'}</strong>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold text-zinc-500 block">Payment</span>
                  <strong>{previewBill.paymentStatus}</strong>
                </div>
              </div>

              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-zinc-100 border-b border-zinc-300 text-zinc-800">
                    <th className="py-1 px-1.5 text-left">#</th>
                    <th className="py-1 px-1.5 text-left">Item</th>
                    <th className="py-1 px-1.5 text-right">Qty</th>
                    <th className="py-1 px-1.5 text-right">Rate</th>
                    <th className="py-1 px-1.5 text-right">Amt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {previewBill.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-1 px-1.5">{idx + 1}</td>
                      <td className="py-1 px-1.5 font-medium">{it.name}</td>
                      <td className="py-1 px-1.5 text-right">
                        {it.qty} {it.unit || ''}
                      </td>
                      <td className="py-1 px-1.5 text-right">₹{it.rate.toFixed(2)}</td>
                      <td className="py-1 px-1.5 text-right font-semibold">₹{it.amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-between items-start gap-3 border-t-2 border-zinc-900 pt-2">
                <div className="flex items-start gap-2.5 max-w-[60%]">
                  {shop.upiId && (
                    <div className="text-center flex-shrink-0">
                      <UpiQrImage
                        upiId={shop.upiId}
                        shopName={shop.shopName}
                        amount={previewBill.totalAmount}
                        invoiceNo={previewBill.invoiceNumber}
                        size={68}
                      />
                      <span className="text-[8px] font-mono text-zinc-600 block mt-0.5">Scan UPI</span>
                    </div>
                  )}
                  <div className="text-[10px] text-zinc-600">
                    <p className="font-bold text-zinc-800">Terms &amp; Conditions:</p>
                    <p className="whitespace-pre-line">
                      {shop.termsAndConditions ||
                        '1. Goods once sold will not be returned.\n2. Subject to local jurisdiction.'}
                    </p>
                  </div>
                </div>
                <div className="w-44 space-y-0.5 text-[11px] text-right">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatINR(previewBill.subtotal)}</span>
                  </div>
                  {previewBill.taxType === 'GST' && (
                    <div className="flex justify-between">
                      <span>CGST + SGST ({previewBill.taxRate}%):</span>
                      <span>{formatINR(previewBill.cgst + previewBill.sgst)}</span>
                    </div>
                  )}
                  {previewBill.taxType === 'IGST' && (
                    <div className="flex justify-between">
                      <span>IGST ({previewBill.taxRate}%):</span>
                      <span>{formatINR(previewBill.igst)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-sm border-t border-zinc-300 pt-1">
                    <span>TOTAL:</span>
                    <span>{formatINR(previewBill.totalAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-end pt-3 border-t border-zinc-200 text-[10px]">
                <span className="text-zinc-500">E. &amp; O.E.</span>
                <div className="text-right">
                  <div className="h-5" />
                  <p className="font-bold text-zinc-800">For {shop.shopName || 'Store'}</p>
                  <p className="text-[9px] text-zinc-500">Authorized Signatory</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="no-print grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadThermalPNG}
            className="py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1 border-b-2 border-purple-800 active:scale-95 transition"
          >
            <Download width={16} height={16} className="w-3.5 h-3.5" />
            PNG ({printLayout === '80mm' ? '80mm' : '58mm'})
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1 border-b-2 border-cyan-800 active:scale-95 transition"
          >
            <Printer width={16} height={16} className="w-3.5 h-3.5" />
            {printLayout === 'a4' ? (isHi ? 'A4 प्रिंट / PDF' : 'Print A4 / PDF') : isHi ? 'प्रिंट' : 'Print'}
          </button>
        </div>
      </section>

      {/* 9. SPLIT BILL & GROUP PAYMENT CALCULATOR */}
      <section className="glass-panel border border-indigo-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
          <Split width={16} height={16} className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs sm:text-sm font-bold text-white">
            {isHi ? '9. स्प्लिट बिल (Cash + UPI + Udhaar)' : '9. Split Bill & Group Payment Calculator'}
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label className="text-[9px] text-zinc-400 block">Total Bill ₹</label>
            <input
              type="number"
              value={splitTotal}
              onChange={(e) => setSplitTotal(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[9px] text-zinc-400 block">Cash Paid ₹</label>
            <input
              type="number"
              value={splitCash}
              onChange={(e) => setSplitCash(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[9px] text-zinc-400 block">UPI Paid ₹</label>
            <input
              type="number"
              value={splitUpi}
              onChange={(e) => setSplitUpi(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[9px] text-zinc-400 block">Split People</label>
            <input
              type="number"
              min="1"
              value={splitPeople}
              onChange={(e) => setSplitPeople(e.target.value)}
              className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between text-xs">
          <div>
            <span className="text-zinc-400 block text-[10px]">
              Per Person ({splitPeople}): <strong className="text-indigo-300">{formatINR(splitRes.perPersonShare)}</strong>
            </span>
          </div>
          <div className="text-right">
            {splitRes.status === 'PENDING_UDHAAR' ? (
              <span className="font-black text-amber-400 font-mono">
                Pending Udhaar: {formatINR(splitRes.pendingUdhaar)}
              </span>
            ) : splitRes.status === 'CHANGE_DUE' ? (
              <span className="font-black text-cyan-400 font-mono">
                Return Change: {formatINR(splitRes.changeToReturn)}
              </span>
            ) : (
              <span className="font-black text-emerald-400">✓ Settled</span>
            )}
          </div>
        </div>
      </section>

      {/* 10. SHOP STAFF ATTENDANCE & KHARCHI LOG */}
      <section className="glass-panel border border-emerald-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Users width={16} height={16} className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs sm:text-sm font-bold text-white">
              {isHi ? '10. स्टाफ हाज़िरी व खर्ची लॉग' : '10. Shop Staff Attendance & Kharchi Log'}
            </h3>
          </div>
          <span className="text-[10px] text-zinc-400 font-mono">{staff.length} staff</span>
        </div>

        <form onSubmit={handleCreateStaff} className="grid grid-cols-4 gap-1.5">
          <input
            type="text"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            placeholder="Staff Name *"
            className="col-span-2 h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
          />
          <input
            type="number"
            value={staffWage}
            onChange={(e) => setStaffWage(e.target.value)}
            placeholder="Wage ₹/day"
            className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
          />
          <button
            type="submit"
            className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1"
          >
            <Plus width={16} height={16} className="w-3.5 h-3.5" />
            Add
          </button>
        </form>

        <div className="space-y-2 max-h-56 overflow-y-auto">
          {staff.length === 0 ? (
            <p className="text-[11px] text-zinc-500 text-center py-2">
              {isHi ? 'कोई स्टाफ नहीं जोड़ा गया।' : 'No staff members added yet.'}
            </p>
          ) : (
            staff.map((st) => {
              const todayAtt = st.attendance[today];
              const earnedDays = Object.values(st.attendance).reduce(
                (acc, v) => acc + (v === 'P' ? 1 : v === 'H' ? 0.5 : 0),
                0
              );
              const netPayable = earnedDays * st.dailyWage - st.kharchiTotal;

              return (
                <div
                  key={st.id}
                  className="p-2.5 rounded-xl bg-zinc-900/75 border border-zinc-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white">{st.name}</span>
                      <span className="text-[10px] text-zinc-400 block font-mono">
                        ₹{st.dailyWage}/day • Kharchi: ₹{st.kharchiTotal} • Net: {formatINR(netPayable)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['P', 'H', 'A'] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => onMarkAttendance(st.id, today, code)}
                          className={`px-2 py-0.5 rounded font-bold text-[10px] border ${
                            todayAtt === code
                              ? code === 'P'
                                ? 'bg-emerald-600 text-white border-emerald-400'
                                : code === 'H'
                                ? 'bg-amber-600 text-white border-amber-400'
                                : 'bg-rose-600 text-white border-rose-400'
                              : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onDeleteStaff(st.id)}
                        className="p-1 text-zinc-500 hover:text-rose-400"
                        aria-label={`Delete staff ${st.name}`}
                      >
                        <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="0"
                      value={kharchiInputs[st.id] || ''}
                      onChange={(e) =>
                        setKharchiInputs((prev) => ({ ...prev, [st.id]: e.target.value }))
                      }
                      placeholder="Kharchi Advance ₹"
                      className="flex-1 px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const amt = parseFloat(kharchiInputs[st.id] || '0');
                        if (!amt || amt <= 0) return;
                        onAddKharchi(st.id, amt, 'Kharchi');
                        setKharchiInputs((prev) => ({ ...prev, [st.id]: '' }));
                      }}
                      className="px-2.5 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40 font-bold text-[10px]"
                    >
                      + Kharchi
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 11. KHARCHA / EXPENSE CATEGORY TRACKER + NET PROFIT */}
      <ExpenseKharchaCard
        bills={bills}
        expenses={expenses}
        lang={lang}
        onAddExpense={onAddExpense}
        onDeleteExpense={onDeleteExpense}
        titlePrefix="11."
      />

      {/* 12. PAYMENT MESSAGE & POLITE FOLLOW-UP TEMPLATES */}
      <section className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
          <MessageSquare width={16} height={16} className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs sm:text-sm font-bold text-white">
            {isHi ? '12. पेमेंट रिमाइंडर व धन्यवाद संदेश' : '12. Payment Message & Follow-Up Templates'}
          </h3>
        </div>

        <div className="space-y-2">
          {templates.map((tpl, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-zinc-900/75 border border-zinc-800 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-cyan-300">{tpl.title}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyTemplate(idx, tpl.text)}
                    className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] flex items-center gap-1"
                  >
                    {copiedIdx === idx ? (
                      <Check width={16} height={16} className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy width={16} height={16} className="w-3 h-3" />
                    )}
                    {copiedIdx === idx ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      window.open(
                        `https://api.whatsapp.com/send?text=${encodeURIComponent(tpl.text)}`,
                        '_blank'
                      )
                    }
                    className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 text-[10px] font-bold"
                  >
                    WhatsApp
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">{tpl.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
