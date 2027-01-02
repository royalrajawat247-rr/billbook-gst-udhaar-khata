import React from 'react';
import { AppTheme, Language, SceneMode } from '../types';
import { APP_ICONS } from '../assets/icons';

interface StickyHeaderProps {
  theme: AppTheme;
  sceneMode: SceneMode;
  lang: Language;
  onToggleThemeAndScene: () => void;
  onToggleLanguage: () => void;
  onOpenHub: () => void;
  activeToast: string | null;
}

export const StickyHeader: React.FC<StickyHeaderProps> = ({
  sceneMode,
  lang,
  onToggleThemeAndScene,
  onToggleLanguage,
  onOpenHub,
  activeToast,
}) => {
  const isHi = lang === 'hi';

  const getOrbStyle = () => {
    if (sceneMode === 1) {
      // Cosmic Galaxy
      return {
        background: 'radial-gradient(circle at 30% 28%, #22d3ee 0%, #a855f7 52%, #09090b 100%)',
        boxShadow:
          '0 0 12px rgba(34, 211, 238, 0.45), 0 0 5px rgba(168, 85, 247, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.6)',
      };
    } else if (sceneMode === 2) {
      // Falling Emerald & Gold Leaves
      return {
        background: 'radial-gradient(circle at 30% 28%, #10b981 0%, #f59e0b 55%, #18181b 100%)',
        boxShadow:
          '0 0 12px rgba(16, 185, 129, 0.45), 0 0 5px rgba(245, 158, 11, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.6)',
      };
    } else {
      // Rotating Square Cyber Grid
      return {
        background: 'radial-gradient(circle at 30% 28%, #38bdf8 0%, #9333ea 55%, #0f172a 100%)',
        boxShadow:
          '0 0 12px rgba(56, 189, 248, 0.45), 0 0 6px rgba(147, 51, 234, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.6)',
      };
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-zinc-800/80 px-3 py-2 transition-colors duration-300">
      <div className="w-full max-w-3xl mx-auto flex items-center justify-between gap-2">
        {/* Top-left 3D Photorealistic Ledger Brand Emblem + Blinking Emerald Corner Dot */}
        <button
          type="button"
          onClick={onOpenHub}
          className="flex items-center gap-[10px] bg-transparent border-none p-0 text-left cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-xl min-w-0 overflow-visible"
          aria-label="Open RR Tech Labs Hub"
          title="Open RR Tech Labs Hub"
        >
          <div className="relative perspective-800 flex-shrink-0 overflow-visible">
            <div className="w-10 h-10 rounded-xl preserve-3d animate-badge-3d transition-transform duration-300 group-hover:scale-105 active:scale-95 bg-[#000000] border border-amber-300/45 shadow-lg shadow-purple-500/25 overflow-hidden">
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

            {/* Permanently Blinking Emerald Corner Dot (animate-ping + solid emerald core) */}
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 pointer-events-none">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-[#000000]" />
            </span>
          </div>

          <div className="flex flex-col text-left min-w-0">
            <div className="text-[13px] sm:text-sm font-extrabold tracking-tight truncate">
              <span className="text-rr-gradient">
                {isHi ? 'बिलबुक: GST व उधार खाता' : 'BillBook: GST & Udhaar Khata'}
              </span>
            </div>
            <span className="text-[10px] text-zinc-400 font-medium tracking-wide truncate">
              {isHi ? 'आरआर टेक लैब्स द्वारा' : 'by RR Tech Labs'}
            </span>
          </div>
        </button>

        {/* Right: Instant EN / हिंदी Toggle & Silent Circular Theme Orb */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="flex items-center rounded-full bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-700/80 px-2 py-1 text-xs font-semibold text-zinc-200 transition active:scale-95 shadow-sm"
            aria-label={`Switch to ${isHi ? 'English' : 'हिंदी'}`}
            title="Switch Language"
          >
            <span
              className={`px-1.5 py-0.5 rounded-full ${
                !isHi ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-zinc-400'
              }`}
            >
              EN
            </span>
            <span className="text-zinc-500 text-[10px]">/</span>
            <span
              className={`px-1.5 py-0.5 rounded-full ${
                isHi ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-zinc-400'
              }`}
            >
              हिंदी
            </span>
          </button>

          {/* Silent Circular Theme Orb (zero text label inside or on the circle) */}
          <button
            type="button"
            onClick={onToggleThemeAndScene}
            className="relative w-8 h-8 rounded-full p-0.5 perspective-800 active:scale-90 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 flex-shrink-0"
            aria-label="Cycle 3D Background Scene"
          >
            <div
              className="w-full h-full rounded-full shadow-lg relative overflow-hidden transition-all duration-300"
              style={getOrbStyle()}
            >
              <div className="absolute top-0.5 left-1 w-2.5 h-1.5 rounded-full bg-white/65 blur-[0.6px]" />
              <div className="absolute bottom-1 right-1 w-1.5 h-1 rounded-full bg-white/20 blur-[0.4px]" />
            </div>
          </button>
        </div>
      </div>

      {/* Smoked-Glass AMOLED Toast Popup with 1px Multi-Color Gradient Border */}
      {activeToast && (
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-10 pointer-events-none z-50">
          <div
            data-testid="amoled-toast"
            className="p-[1px] rounded-full rr-gradient-border shadow-2xl shadow-black/90 animate-fade-in"
          >
            <div
              className="px-3.5 py-1 rounded-full text-[11px] font-semibold text-zinc-100 flex items-center gap-2 whitespace-nowrap backdrop-blur-md"
              style={{ backgroundColor: 'rgba(10, 12, 18, 0.92)' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-rr-gradient font-bold">{activeToast}</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
