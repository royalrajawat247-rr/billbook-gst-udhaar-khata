import React, { useState } from 'react';
import { X, Printer, Share2, FileText, Download, Copy, Check, MessageSquare } from 'lucide-react';
import { Bill, Language, ShopProfile } from '../types';
import {
  buildWhatsAppBillMessage,
  copyBillSummaryToClipboard,
  formatINR,
  getWhatsAppShareUrl,
} from '../utils/billing';
import { shareBillWithWhatsAppAndPdf } from '../utils/billPdf';
import { renderThermalReceiptToDataUrl } from '../utils/businessTools';
import { UpiQrImage } from './UpiQrImage';

interface PrintableReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  bill: Bill | null;
  shop: ShopProfile;
  lang: Language;
}

export const PrintableReceiptModal: React.FC<PrintableReceiptModalProps> = ({
  isOpen,
  onClose,
  bill,
  shop,
  lang,
}) => {
  const [format, setFormat] = useState<'thermal58' | 'thermal80' | 'a4'>('thermal58');
  const [showTextPreview, setShowTextPreview] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const isHi = lang === 'hi';

  if (!isOpen || !bill) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPNG = () => {
    const widthMm: 58 | 80 = format === 'thermal80' ? 80 : 58;
    const dataUrl = renderThermalReceiptToDataUrl(bill, shop, widthMm);
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${bill.invoiceNumber}_${widthMm}mm.png`;
    a.click();
  };

  const handleWhatsAppShare = () => {
    const url = getWhatsAppShareUrl(bill, shop, lang);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleWhatsAppPdfShare = async () => {
    const result = await shareBillWithWhatsAppAndPdf(bill, shop, lang);
    if (result === 'shared-file') {
      setPdfNotice(isHi ? 'PDF बिल शेयर शीट खुल गई' : 'PDF bill share sheet opened');
    } else if (result === 'downloaded-pdf-and-whatsapp') {
      setPdfNotice(
        isHi
          ? 'PDF सेव हुआ और व्हाट्सएप टेक्स्ट तैयार है'
          : 'PDF saved & WhatsApp summary opened'
      );
    }
    if (result !== 'cancelled') {
      setTimeout(() => setPdfNotice(null), 3000);
    }
  };

  const handleCopySummary = async () => {
    const ok = await copyBillSummaryToClipboard(bill, shop, lang);
    if (ok) {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    }
  };


  return (
    <div
      data-print-modal-root="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
    >
      <div
        data-print-modal-dialog="true"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto glass-panel specular-card border border-cyan-500/30 rounded-2xl p-4 sm:p-5 shadow-2xl text-zinc-100 flex flex-col"
        role="dialog"
        aria-label="Invoice Print & Share Preview"
      >
        {/* Header Controls (no-print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <FileText width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              {isHi ? 'रसीद व चालान प्रीव्यू' : 'Receipt & Invoice Preview'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {/* Format toggle: 58mm / 80mm / 3-Inch / A4 Invoice */}
            <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[11px]">
              <button
                type="button"
                onClick={() => setFormat('thermal58')}
                className={`px-2 py-0.5 rounded font-medium transition ${
                  format === 'thermal58' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                58mm
              </button>
              <button
                type="button"
                onClick={() => setFormat('thermal80')}
                className={`px-2 py-0.5 rounded font-medium transition ${
                  format === 'thermal80' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                80mm / 3-Inch
              </button>
              <button
                type="button"
                onClick={() => setFormat('a4')}
                className={`px-2 py-0.5 rounded font-medium transition ${
                  format === 'a4' ? 'bg-cyan-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                A4 Invoice
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
            >
              <X width={16} height={16} className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PRINTABLE RECEIPT CONTAINER */}
        <div className="my-4 flex justify-center">
          {format !== 'a4' ? (
            /* THERMAL RECEIPT VIEW (58mm/80mm style) */
            <div
              className={`printable-area w-full ${
                format === 'thermal58'
                  ? 'print-mode-thermal-58 max-w-[260px]'
                  : 'print-mode-thermal-80 max-w-[340px]'
              } bg-white text-black p-4 rounded-xl shadow-lg font-mono tabular-nums text-xs leading-tight border border-zinc-300`}
            >
              <div className="text-center pb-2 border-b border-dashed border-zinc-400">
                <h4 className="font-bold text-base uppercase tracking-wider">{shop.shopName || 'BILLBOOK STORE'}</h4>
                {shop.ownerName && <p className="text-[10px] text-zinc-600">Prop: {shop.ownerName}</p>}
                {shop.address && <p className="text-[10px] text-zinc-600">{shop.address}</p>}
                {shop.phone && <p className="text-[10px] text-zinc-600">Tel: {shop.phone}</p>}
                {shop.gstin && <p className="text-[10px] font-bold mt-0.5">GSTIN: {shop.gstin}</p>}
              </div>

              <div className="py-2 border-b border-dashed border-zinc-400 text-[11px]">
                <div className="flex justify-between">
                  <span>INV: <strong>{bill.invoiceNumber}</strong></span>
                  <span>{bill.date}</span>
                </div>
                {bill.customerName && (
                  <div className="flex justify-between mt-0.5">
                    <span>Cust: {bill.customerName}</span>
                    <span>{bill.customerPhone}</span>
                  </div>
                )}
                <div className="mt-0.5">
                  <span>Pay: <strong>{bill.paymentStatus}</strong></span>
                </div>
              </div>

              {/* Items Table */}
              <div className="py-2 border-b border-dashed border-zinc-400">
                <div className="grid grid-cols-6 font-bold pb-1 text-[10px] uppercase border-b border-zinc-200">
                  <span className="col-span-3">Item</span>
                  <span className="text-right">Qty</span>
                  <span className="text-right">Rate</span>
                  <span className="text-right">Amt</span>
                </div>
                <div className="pt-1 space-y-1">
                  {bill.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-6 text-[11px]">
                      <span className="col-span-3 truncate">{item.name}</span>
                      <span className="text-right">{item.qty}</span>
                      <span className="text-right">{item.rate}</span>
                      <span className="text-right font-semibold">{item.amount}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="py-2 border-b border-dashed border-zinc-400 text-[11px] space-y-0.5">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal:</span>
                  <span>₹{bill.subtotal.toFixed(2)}</span>
                </div>
                {bill.discountTotal > 0 && (
                  <div className="flex justify-between text-zinc-600">
                    <span>Discount:</span>
                    <span>-₹{bill.discountTotal.toFixed(2)}</span>
                  </div>
                )}
                {bill.cgst > 0 && (
                  <div className="flex justify-between text-zinc-600">
                    <span>CGST ({bill.taxRate / 2}%):</span>
                    <span>₹{bill.cgst.toFixed(2)}</span>
                  </div>
                )}
                {bill.sgst > 0 && (
                  <div className="flex justify-between text-zinc-600">
                    <span>SGST ({bill.taxRate / 2}%):</span>
                    <span>₹{bill.sgst.toFixed(2)}</span>
                  </div>
                )}
                {bill.igst > 0 && (
                  <div className="flex justify-between text-zinc-600">
                    <span>IGST ({bill.taxRate}%):</span>
                    <span>₹{bill.igst.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black pt-1 border-t border-zinc-300">
                  <span>TOTAL:</span>
                  <span className="tabular-nums">{formatINR(bill.totalAmount)}</span>
                </div>
                {bill.paymentStatus === 'Credit' && (
                  <>
                    {(bill.paidAmount || 0) > 0 && (
                      <div className="flex justify-between text-zinc-700 font-semibold">
                        <span>Paid Now:</span>
                        <span className="tabular-nums">{formatINR(Math.min(bill.totalAmount, bill.paidAmount || 0))}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-black font-bold">
                      <span>Balance Due:</span>
                      <span className="tabular-nums">{formatINR(Math.max(0, bill.totalAmount - (bill.paidAmount || 0)))}</span>
                    </div>
                    {bill.dueDate && (
                      <div className="flex justify-between text-zinc-600">
                        <span>Due Date:</span>
                        <span>{bill.dueDate}</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="pt-2 text-center text-[10px] text-zinc-600 space-y-1.5">
                {shop.upiId && (
                  <div className="flex flex-col items-center gap-1 pt-0.5">
                    <UpiQrImage
                      upiId={shop.upiId}
                      shopName={shop.shopName}
                      amount={
                        bill.paymentStatus === 'Credit'
                          ? Math.max(0, bill.totalAmount - (bill.paidAmount || 0)) || bill.totalAmount
                          : bill.totalAmount
                      }
                      invoiceNo={bill.invoiceNumber}
                      size={format === 'thermal58' ? 68 : 80}
                    />
                    <p className="font-mono text-zinc-800">UPI ID: {shop.upiId}</p>
                  </div>
                )}
                {shop.termsAndConditions && (
                  <p className="text-[9px] text-zinc-600 whitespace-pre-line">{shop.termsAndConditions}</p>
                )}
                <p className="pt-1 text-zinc-700 font-semibold">Auth. Signatory: ________________</p>
                <p>*** THANK YOU! VISIT AGAIN ***</p>
                <p className="text-[9px] text-zinc-400">Printed with BillBook: GST &amp; Udhaar Khata</p>
              </div>
            </div>
          ) : (
            /* FORMAL A4 GST TAX INVOICE VIEW */
            <div className="printable-area print-mode-a4 w-full bg-white text-black p-5 rounded-xl shadow-lg text-xs tabular-nums leading-normal border border-zinc-300">
              <div className="flex justify-between items-start pb-3 border-b-2 border-zinc-900">
                <div>
                  <h3 className="text-lg font-black text-zinc-900 uppercase tracking-tight">
                    {shop.shopName || 'BILLBOOK STORE'}
                  </h3>
                  {shop.ownerName && <p className="text-zinc-700">Proprietor: {shop.ownerName}</p>}
                  {shop.address && <p className="text-zinc-600">{shop.address}</p>}
                  {shop.phone && <p className="text-zinc-600">Phone: {shop.phone}</p>}
                  {shop.gstin && (
                    <p className="font-mono font-bold text-zinc-800 mt-1">GSTIN: {shop.gstin}</p>
                  )}
                </div>
                <div className="text-right">
                  <span className="px-2 py-1 rounded bg-zinc-900 text-white font-bold text-xs uppercase tracking-wider">
                    TAX INVOICE
                  </span>
                  <p className="mt-2 font-mono font-bold text-sm">#{bill.invoiceNumber}</p>
                  <p className="text-zinc-600">Date: {bill.date}</p>
                </div>
              </div>

              {/* Billed To */}
              <div className="grid grid-cols-2 gap-4 py-3 border-b border-zinc-200">
                <div>
                  <span className="text-[10px] text-zinc-500 uppercase font-bold block">Billed To</span>
                  <p className="font-bold text-sm text-zinc-900">{bill.customerName || 'Cash Customer'}</p>
                  {bill.customerPhone && <p className="text-zinc-600">Phone: {bill.customerPhone}</p>}
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold block">Payment Details</span>
                  <p className="font-semibold text-zinc-800">Status: {bill.paymentStatus}</p>
                  {bill.paymentStatus === 'Credit' && (
                    <>
                      {(bill.paidAmount || 0) > 0 && (
                        <p className="text-[11px] text-emerald-700 font-semibold">
                          Paid Now: {formatINR(Math.min(bill.totalAmount, bill.paidAmount || 0))}
                        </p>
                      )}
                      <p className="text-[11px] text-amber-700 font-bold">
                        Balance Due: {formatINR(Math.max(0, bill.totalAmount - (bill.paidAmount || 0)))}
                      </p>
                      {bill.dueDate && (
                        <p className="text-[11px] text-zinc-600">Due Date: {bill.dueDate}</p>
                      )}
                    </>
                  )}
                  {shop.upiId && <p className="font-mono text-[11px] text-zinc-600">UPI: {shop.upiId}</p>}
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full mt-3 border-collapse">
                <thead>
                  <tr className="bg-zinc-100 text-zinc-800 border-b border-zinc-300 text-[11px]">
                    <th className="py-1.5 px-2 text-left">#</th>
                    <th className="py-1.5 px-2 text-left">Item Description</th>
                    <th className="py-1.5 px-2 text-right">Qty</th>
                    <th className="py-1.5 px-2 text-right">Rate (₹)</th>
                    <th className="py-1.5 px-2 text-right">Disc %</th>
                    <th className="py-1.5 px-2 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {bill.items.map((item, idx) => (
                    <tr key={idx} className="text-zinc-800">
                      <td className="py-1.5 px-2">{idx + 1}</td>
                      <td className="py-1.5 px-2 font-medium">{item.name}</td>
                      <td className="py-1.5 px-2 text-right">{item.qty}</td>
                      <td className="py-1.5 px-2 text-right">{item.rate.toFixed(2)}</td>
                      <td className="py-1.5 px-2 text-right">{item.discountPercent || 0}%</td>
                      <td className="py-1.5 px-2 text-right font-semibold">{item.amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Calculation Summary */}
              <div className="mt-4 flex justify-between items-start gap-4 border-t-2 border-zinc-900 pt-3">
                <div className="max-w-[58%] flex items-start gap-3">
                  {shop.upiId && (
                    <div className="text-center flex-shrink-0">
                      <UpiQrImage
                        upiId={shop.upiId}
                        shopName={shop.shopName}
                        amount={
                          bill.paymentStatus === 'Credit'
                            ? Math.max(0, bill.totalAmount - (bill.paidAmount || 0)) || bill.totalAmount
                            : bill.totalAmount
                        }
                        invoiceNo={bill.invoiceNumber}
                        size={76}
                      />
                      <span className="text-[9px] font-mono text-zinc-600 block mt-0.5">Scan to Pay UPI</span>
                    </div>
                  )}
                  <div className="text-[10px] text-zinc-600">
                    <p className="font-bold text-zinc-800">Terms &amp; Conditions:</p>
                    {shop.termsAndConditions ? (
                      <p className="whitespace-pre-line">{shop.termsAndConditions}</p>
                    ) : (
                      <>
                        <p>1. Goods once sold will not be taken back or exchanged.</p>
                        <p>2. Payment due immediately unless Udhaar credit terms agreed.</p>
                      </>
                    )}
                  </div>
                </div>
                <div className="w-52 space-y-1 text-right">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal:</span>
                    <span className="tabular-nums">₹{bill.subtotal.toFixed(2)}</span>
                  </div>
                  {bill.discountTotal > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Discount:</span>
                      <span className="tabular-nums">-₹{bill.discountTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {bill.cgst > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>CGST ({bill.taxRate / 2}%):</span>
                      <span className="tabular-nums">₹{bill.cgst.toFixed(2)}</span>
                    </div>
                  )}
                  {bill.sgst > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>SGST ({bill.taxRate / 2}%):</span>
                      <span className="tabular-nums">₹{bill.sgst.toFixed(2)}</span>
                    </div>
                  )}
                  {bill.igst > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>IGST ({bill.taxRate}%):</span>
                      <span className="tabular-nums">₹{bill.igst.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-black text-zinc-900 pt-1 border-t border-zinc-300">
                    <span>TOTAL:</span>
                    <span className="tabular-nums">{formatINR(bill.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Signature Box */}
              <div className="mt-6 flex justify-between items-end pt-4 border-t border-zinc-200">
                <p className="text-[10px] text-zinc-400">E. &amp; O.E.</p>
                <div className="text-right">
                  <div className="h-8"></div>
                  <p className="font-bold text-zinc-800 text-[11px]">For {shop.shopName || 'Store'}</p>
                  <p className="text-[9px] text-zinc-500">Authorized Signatory</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Optional WhatsApp Formatted Text Summary Preview */}
        {showTextPreview && (
          <div className="no-print mt-2.5 p-2.5 rounded-xl bg-zinc-950 border border-emerald-500/30 text-xs text-zinc-300 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-400">
              <span className="flex items-center gap-1.5">
                <MessageSquare width={16} height={16} className="w-3.5 h-3.5" />
                {isHi ? 'व्हाट्सएप टेक्स्ट सारांश' : 'WhatsApp Text Summary Preview'}
              </span>
              <button
                type="button"
                onClick={handleCopySummary}
                className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] flex items-center gap-1"
              >
                {copiedSummary ? (
                  <>
                    <Check width={16} height={16} className="w-3 h-3 text-emerald-400" />
                    <span>{isHi ? 'कॉपी हुआ!' : 'Copied!'}</span>
                  </>
                ) : (
                  <>
                    <Copy width={16} height={16} className="w-3 h-3" />
                    <span>{isHi ? 'कॉपी करें' : 'Copy'}</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-2 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono whitespace-pre-wrap text-zinc-300 max-h-40 overflow-y-auto select-all">
              {buildWhatsAppBillMessage(bill, shop, lang)}
            </pre>
          </div>
        )}

        {/* Action Buttons (no-print) */}
        {pdfNotice && (
          <div className="no-print mb-2 px-3 py-1.5 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-[11px] font-semibold text-cyan-200 text-center">
            {pdfNotice}
          </div>
        )}
        <div className="no-print pt-3 border-t border-zinc-800 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 transition active:scale-95 whitespace-nowrap"
            title={isHi ? 'व्हाट्सएप पर टेक्स्ट भेजें' : 'Share Formatted Text on WhatsApp'}
          >
            <Share2 width={16} height={16} className="w-4 h-4" />
            <span>{isHi ? 'व्हाट्सएप टेक्स्ट' : 'WhatsApp Text'}</span>
          </button>

          <button
            type="button"
            onClick={handleWhatsAppPdfShare}
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-600/20 transition active:scale-95 whitespace-nowrap"
            title={isHi ? 'व्हाट्सएप पर PDF बिल भेजें' : 'Attach & Share PDF Snippet on WhatsApp'}
          >
            <FileText width={16} height={16} className="w-4 h-4" />
            <span>{isHi ? 'व्हाट्सएप + PDF' : 'WhatsApp + PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-zinc-700 transition active:scale-95 whitespace-nowrap"
            title={isHi ? 'टेक्स्ट सारांश कॉपी करें' : 'Copy Text Summary'}
          >
            {copiedSummary ? (
              <>
                <Check width={16} height={16} className="w-4 h-4 text-emerald-400" />
                <span>{isHi ? 'कॉपी हुआ' : 'Copied'}</span>
              </>
            ) : (
              <>
                <Copy width={16} height={16} className="w-4 h-4" />
                <span>{isHi ? 'टेक्स्ट कॉपी' : 'Copy Text'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowTextPreview(!showTextPreview)}
            className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition active:scale-95 whitespace-nowrap ${
              showTextPreview
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
            }`}
            title={isHi ? 'टेक्स्ट प्रीव्यू देखें' : 'Toggle Text Summary Preview'}
          >
            <MessageSquare width={16} height={16} className="w-4 h-4" />
            <span className="hidden sm:inline">{isHi ? 'प्रीव्यू' : 'Preview'}</span>
          </button>

          <button
            onClick={handleDownloadPNG}
            className="flex-1 py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-purple-600/20 transition active:scale-95 whitespace-nowrap"
          >
            <Download width={16} height={16} className="w-4 h-4" />
            <span>{isHi ? 'PNG' : 'PNG'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-600/20 transition active:scale-95 whitespace-nowrap"
          >
            <Printer width={16} height={16} className="w-4 h-4" />
            <span>{isHi ? 'प्रिंट' : 'Print'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
