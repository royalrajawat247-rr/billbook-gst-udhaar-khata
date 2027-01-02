import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { APP_ICONS } from '../assets/icons';

const SPLASH_FEATURES = [
  'GST & Non-GST Instant Invoices',
  'Customer Udhaar Khata & Reminders',
  'Exact-Amount UPI QR Generator',
  '100% Offline • On-Device Data Vault',
] as const;

export const SplashScreen: React.FC = () => {
  const [fadingOut, setFadingOut] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 1500);

    const removeTimer = window.setTimeout(() => {
      setDismissed(true);
    }, 1800);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="BillBook: GST & Udhaar Khata"
      data-testid="app-splash-screen"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#000000',
        opacity: fadingOut ? 0 : 1,
        transition: 'opacity 300ms ease-out',
        pointerEvents: fadingOut ? 'none' : 'auto',
        paddingTop: 'max(20px, env(safe-area-inset-top))',
        paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
      }}
      className="flex flex-col items-center justify-between px-5 select-none"
    >
      {/* Top spacer to keep main centerpiece visually balanced */}
      <div className="h-4" aria-hidden="true" />

      {/* Centerpiece Logo, Title, Subtitle & Compact Smoked-Glass Feature Box */}
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        <img
          src={APP_ICONS.splashEmblem}
          alt="BillBook 3D Ledger Emblem"
          width={116}
          height={116}
          loading="eager"
          decoding="sync"
          className="w-[116px] h-[116px] object-contain block mb-4"
        />

        <h1 className="text-[22px] sm:text-2xl font-black tracking-tight leading-tight text-rr-gradient">
          BillBook: GST &amp; Udhaar Khata
        </h1>
        <p className="mt-1.5 text-xs sm:text-[13px] font-medium text-zinc-300 tracking-wide">
          Smart Offline Shop Billing &amp; Ledger
        </p>

        {/* Compact Smoked-Glass Feature Box with 1px subtle gradient border on #080B12 */}
        <div
          className="mt-5 w-full rounded-2xl p-[1px]"
          style={{
            background:
              'linear-gradient(135deg, rgba(56, 189, 248, 0.48), rgba(192, 132, 252, 0.38), rgba(251, 146, 60, 0.35), rgba(52, 211, 153, 0.48))',
          }}
        >
          <ul
            className="w-full rounded-[15px] px-4 py-3.5 space-y-2 text-left"
            style={{ background: '#080B12' }}
          >
            {SPLASH_FEATURES.map((label) => (
              <li
                key={label}
                className="flex items-center gap-2.5 text-xs font-medium text-zinc-200"
              >
                <Check
                  width={16}
                  height={16}
                  className="w-4 h-4 text-emerald-400 flex-shrink-0"
                />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Pinned Bottom Attribution above safe-area-inset-bottom */}
      <div className="flex flex-col items-center text-center pb-1">
        <span className="text-[10px] font-semibold tracking-[0.2em] text-zinc-500 uppercase">
          POWERED BY
        </span>
        <span className="mt-0.5 text-sm font-black tracking-[0.14em] text-rr-gradient">
          RR TECH LABS
        </span>
        <span className="mt-0.5 text-[11px] font-mono text-zinc-400">
          @rrtech_labs_official
        </span>
      </div>
    </div>
  );
};
