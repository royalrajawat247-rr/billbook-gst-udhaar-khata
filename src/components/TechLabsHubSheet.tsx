import React from 'react';
import { X, Sparkles, CheckCircle2 } from 'lucide-react';
import { Language } from '../types';
import { EcosystemBoxes } from './EcosystemBoxes';
import { APP_ICONS } from '../assets/icons';

interface TechLabsHubSheetProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

export const TechLabsHubSheet: React.FC<TechLabsHubSheetProps> = ({ isOpen, onClose, lang }) => {
  if (!isOpen) return null;

  const isHi = lang === 'hi';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto glass-panel border border-cyan-500/30 sm:rounded-2xl rounded-t-2xl p-3.5 sm:p-4 shadow-2xl text-zinc-100 flex flex-col"
        role="dialog"
        aria-label="RR Tech Labs Hub"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#000000] border border-amber-300/45 shadow-lg overflow-hidden flex-shrink-0">
              <img
                src={APP_ICONS.brandLedger}
                alt="BillBook 3D Ledger"
                width={40}
                height={40}
                loading="eager"
                decoding="sync"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-[18px] sm:text-[20px] font-extrabold tracking-tight flex items-center gap-1.5 truncate">
                <span className="text-rr-gradient">
                  {isHi ? 'आरआर टेक लैब्स हब' : 'RR Tech Labs Hub'}
                </span>
                <Sparkles width={16} height={16} className="w-4 h-4 text-amber-400 flex-shrink-0" />
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                {isHi ? 'आधिकारिक अपडेट व ऐप इकोसिस्टम' : 'Official Updates & Ecosystem'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Hub"
            className="p-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 transition flex-shrink-0"
          >
            <X width={16} height={16} className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-3.5 py-3.5 text-xs">
          {/* What's New Section */}
          <div className="p-3 sm:p-3.5 rounded-xl bg-gradient-to-br from-cyan-950/40 via-zinc-900/60 to-purple-950/30 border border-cyan-500/25">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300 text-xs mb-2">
              <CheckCircle2 width={16} height={16} className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              {isHi ? 'नए फीचर्स व अपडेट्स' : "What's New in Pro Studio"}
            </div>
            <ul className="space-y-1.5 text-zinc-300 text-[11px] leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 mt-0.5">•</span>
                <span>
                  <strong>{isHi ? 'ग्राहक प्रोफ़ाइल फ़ोटो:' : 'Khata Profile Photos:'}</strong>{' '}
                  {isHi
                    ? 'ग्राहक खाते में कैमरा या गैलरी से फ़ोटो सेव करें।'
                    : 'Capture or upload customer profile photos offline.'}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 mt-0.5">•</span>
                <span>
                  <strong>{isHi ? 'लाइव 3D बैकग्राउंड्स:' : '3 Live 3D Backdrops:'}</strong>{' '}
                  {isHi
                    ? 'कॉस्मिक गैलेक्सी, पन्ना-स्वर्ण पत्तियां और साइबर ग्रिड।'
                    : 'Cosmic Galaxy, Falling Emerald & Gold Leaves & Cyber Grid.'}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 mt-0.5">•</span>
                <span>
                  <strong>{isHi ? 'इन्वेंटरी, GST व थोक खाता:' : 'Billing, Inventory & Khata:'}</strong>{' '}
                  {isHi
                    ? 'सटीक UPI QR, स्टॉक अलर्ट, थर्मल रसीद और CSV एक्सपोर्ट।'
                    : 'Exact UPI QR, auto stock deduction, 58mm receipt & CSV export.'}
                </span>
              </li>
            </ul>
          </div>

          {/* Two Separate Ecosystem Boxes */}
          <EcosystemBoxes lang={lang} />
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
          <span>RR Tech Labs © 2026</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium"
          >
            {isHi ? 'बंद करें' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
