import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { X, Copy, Check, QrCode, Download, ShieldCheck } from 'lucide-react';
import { Language } from '../types';
import { buildUPIPayUrl, formatINR } from '../utils/billing';

interface UPIQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  upiId: string;
  shopName: string;
  amount: number;
  invoiceNo: string;
  lang: Language;
}

export const UPIQRModal: React.FC<UPIQRModalProps> = ({
  isOpen,
  onClose,
  upiId,
  shopName,
  amount,
  invoiceNo,
  lang,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const isHi = lang === 'hi';

  const upiUrl = buildUPIPayUrl(upiId, shopName, amount, invoiceNo);

  useEffect(() => {
    if (!isOpen || !canvasRef.current || !upiUrl) return;

    QRCode.toCanvas(
      canvasRef.current,
      upiUrl,
      {
        width: 230,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      },
      (err) => {
        if (err) console.error('QR code generation error:', err);
      }
    );
  }, [isOpen, upiUrl]);

  const handleCopyUPI = () => {
    if (upiId) {
      navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadQR = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `UPI-QR-${invoiceNo || 'bill'}.png`;
    a.click();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-xs glass-panel border border-cyan-500/30 rounded-2xl p-5 shadow-2xl text-zinc-100 flex flex-col items-center text-center"
        role="dialog"
        aria-label="UPI Payment QR Code"
      >
        <div className="w-full flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <QrCode width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              {isHi ? 'सटीक UPI QR कोड' : 'Exact-Amount UPI QR'}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
          >
            <X width={16} height={16} className="w-4 h-4" />
          </button>
        </div>

        {/* Merchant & Amount Info */}
        <div className="mt-3">
          <p className="text-xs text-zinc-400 font-medium">{shopName || 'RR Tech Labs Merchant'}</p>
          <div className="text-2xl font-black text-cyan-400 mt-0.5 tracking-tight">
            {formatINR(amount)}
          </div>
          <p className="text-[10px] text-zinc-500">
            {invoiceNo ? `${isHi ? 'बिल क्र.' : 'Invoice #'}: ${invoiceNo}` : ''}
          </p>
        </div>

        {/* QR Code Canvas */}
        <div className="mt-3 p-3 bg-white rounded-xl shadow-inner border-2 border-cyan-500/30">
          {upiId ? (
            <canvas ref={canvasRef} className="rounded" />
          ) : (
            <div className="w-[200px] h-[200px] flex flex-col items-center justify-center text-zinc-700 text-xs p-4">
              <p className="font-semibold text-rose-600 mb-1">
                {isHi ? 'UPI ID सेट नहीं है' : 'No UPI ID Configured'}
              </p>
              <p className="text-[10px] text-zinc-500">
                {isHi ? 'सेटिंग्स में जाकर अपनी UPI ID जोड़ें' : 'Please configure your UPI ID in Settings'}
              </p>
            </div>
          )}
        </div>

        {/* UPI ID Pill with Copy */}
        {upiId && (
          <div className="mt-3 w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs">
            <div className="text-left overflow-hidden">
              <span className="text-[9px] text-zinc-500 block uppercase">UPI ID</span>
              <span className="text-[11px] font-mono text-zinc-200 truncate block">{upiId}</span>
            </div>
            <button
              onClick={handleCopyUPI}
              className="p-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-cyan-400 flex items-center gap-1 text-[10px] font-semibold"
              title="Copy UPI ID"
            >
              {copied ? (
                <Check width={16} height={16} className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy width={16} height={16} className="w-3.5 h-3.5" />
              )}
              <span>{copied ? (isHi ? 'कॉपी हुआ' : 'Copied') : isHi ? 'कॉपी' : 'Copy'}</span>
            </button>
          </div>
        )}

        {/* Accepted Apps Badges */}
        <div className="mt-3 flex items-center justify-center gap-2 text-[10px] text-zinc-400">
          <span className="px-1.5 py-0.5 rounded bg-zinc-800/80 border border-zinc-700">GPay</span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-800/80 border border-zinc-700">PhonePe</span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-800/80 border border-zinc-700">Paytm</span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-800/80 border border-zinc-700">BHIM</span>
        </div>

        {/* Actions */}
        <div className="mt-4 w-full flex gap-2">
          <button
            onClick={handleDownloadQR}
            disabled={!upiId}
            className="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 border border-zinc-700 transition"
          >
            <Download width={16} height={16} className="w-3.5 h-3.5" />
            {isHi ? 'डाउनलोड QR' : 'Save QR'}
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-600/30 transition"
          >
            {isHi ? 'संपन्न' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
