import React from 'react';
import { Language } from '../types';
import { APP_ICONS } from '../assets/icons';

export type TabType = 'bills' | 'khata' | 'tools' | 'settings';

interface BottomNavProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  lang: Language;
  onOpenVoice: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  lang,
  onOpenVoice,
}) => {
  const isHi = lang === 'hi';

  const leftTabs: Array<{ id: TabType; label: string; iconSrc: string }> = [
    {
      id: 'bills',
      label: isHi ? 'बिल' : 'Bills',
      iconSrc: APP_ICONS.navBills,
    },
    {
      id: 'khata',
      label: isHi ? 'खाता' : 'Khata',
      iconSrc: APP_ICONS.navKhata,
    },
  ];

  const rightTabs: Array<{ id: TabType; label: string; iconSrc: string }> = [
    {
      id: 'tools',
      label: isHi ? 'टूल्स' : 'Tools',
      iconSrc: APP_ICONS.navTools,
    },
    {
      id: 'settings',
      label: isHi ? 'सेटिंग्स' : 'Settings',
      iconSrc: APP_ICONS.navSettings,
    },
  ];

  // 5-slot floating dock: [Bills=0, Khata=1, Voice=2, Tools=3, Settings=4]
  const activeSlotIndex =
    activeTab === 'bills'
      ? 0
      : activeTab === 'khata'
      ? 1
      : activeTab === 'tools'
      ? 3
      : 4;

  return (
    <div
      className="fixed left-0 right-0 z-40 px-2.5 pointer-events-none no-print"
      style={{ bottom: 'max(8px, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="Main Navigation"
        className="pointer-events-auto relative max-w-md mx-auto h-[62px] rounded-2xl border border-zinc-800/85 shadow-[0_14px_34px_rgba(0,0,0,0.92)] backdrop-blur-xl overflow-visible"
        style={{ backgroundColor: 'rgba(10, 12, 18, 0.88)' }}
      >
        {/* Smooth SVG Concave Curved Dip gliding under the active tab */}
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none"
        >
          <div
            data-testid="nav-concave-dip"
            data-active-slot={activeSlotIndex}
            className="absolute top-0 left-0 h-full w-[20%]"
            style={{
              transform: `translateX(${activeSlotIndex * 100}%)`,
              transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg
              viewBox="0 0 100 62"
              preserveAspectRatio="none"
              className="w-full h-full block"
            >
              <defs>
                <linearGradient id="concaveNotchGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="35%" stopColor="#C084FC" />
                  <stop offset="70%" stopColor="#FB923C" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
                <radialGradient id="concaveNotchFill" cx="50%" cy="22%" r="72%">
                  <stop offset="0%" stopColor="rgba(56, 189, 248, 0.2)" />
                  <stop offset="55%" stopColor="rgba(192, 132, 252, 0.08)" />
                  <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
                </radialGradient>
              </defs>
              {/* Soft glow basin beneath top concave dip */}
              <path
                d="M 2 0 C 20 0 28 9.5 50 9.5 C 72 9.5 80 0 98 0 L 100 62 L 0 62 Z"
                fill="url(#concaveNotchFill)"
              />
              {/* Crisp luminous concave rim highlight above the icon */}
              <path
                d="M 4 0.9 C 22 0.9 29 9.2 50 9.2 C 71 9.2 78 0.9 96 0.9"
                fill="none"
                stroke="url(#concaveNotchGlow)"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* 5 Equal Columns */}
        <div className="relative z-10 h-full grid grid-cols-5 items-center">
          {leftTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className="h-full pt-1.5 flex flex-col items-center justify-center gap-0.5 bg-transparent border-none p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl transition-transform active:scale-95"
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <div
                  className={`transition-transform duration-300 ${
                    isActive ? 'scale-105 translate-y-0.5' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={tab.iconSrc}
                    alt={tab.label}
                    width={26}
                    height={26}
                    loading="eager"
                    decoding="sync"
                    className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-lg object-cover bg-[#000000]"
                  />
                </div>
                <span
                  className={`text-[10px] leading-none font-bold tracking-wide transition-colors ${
                    isActive ? 'text-rr-gradient' : 'text-zinc-400'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}

          {/* Center Elevated 3D Metallic-Gold & Neon-Ring Voice Microphone Orb */}
          <div className="relative flex flex-col items-center justify-end h-full pb-1.5">
            <div className="relative -top-3.5 flex items-center justify-center">
              {/* GPU-light concentric equalizer pulse ring */}
              <span
                aria-hidden="true"
                className="voice-ring-wave absolute inset-0 rounded-full border border-cyan-400/60 pointer-events-none"
              />
              {/* Outer Neon Multi-Color Gradient Halo Ring */}
              <div className="p-[2px] rounded-full rr-gradient-border shadow-lg shadow-purple-500/30">
                <button
                  type="button"
                  onClick={onOpenVoice}
                  className="relative w-11 h-11 rounded-full voice-orb-3d overflow-hidden flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 bg-[#000000]"
                  aria-label="Voice Quick Entry"
                  title="Voice Quick Entry"
                >
                  <img
                    src={APP_ICONS.navVoice}
                    alt="Voice Quick Entry"
                    width={44}
                    height={44}
                    loading="eager"
                    decoding="sync"
                    className="w-full h-full object-cover rounded-full"
                  />
                  {/* Tiny live GPU-light equalizer wave overlay */}
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 inset-x-0 flex items-end justify-center gap-[2px] h-2 pointer-events-none"
                  >
                    <span className="voice-eq-bar w-[2px] h-2 rounded-full bg-cyan-300" style={{ animationDelay: '0ms' }} />
                    <span className="voice-eq-bar w-[2px] h-2 rounded-full bg-purple-300" style={{ animationDelay: '180ms' }} />
                    <span className="voice-eq-bar w-[2px] h-2 rounded-full bg-amber-300" style={{ animationDelay: '340ms' }} />
                  </span>
                </button>
              </div>
            </div>
            <span className="text-[10px] leading-none font-extrabold text-rr-gradient tracking-wide -mt-2">
              {isHi ? 'वॉयस' : 'Voice'}
            </span>
          </div>

          {rightTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className="h-full pt-1.5 flex flex-col items-center justify-center gap-0.5 bg-transparent border-none p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl transition-transform active:scale-95"
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <div
                  className={`transition-transform duration-300 ${
                    isActive ? 'scale-105 translate-y-0.5' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={tab.iconSrc}
                    alt={tab.label}
                    width={26}
                    height={26}
                    loading="eager"
                    decoding="sync"
                    className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-lg object-cover bg-[#000000]"
                  />
                </div>
                <span
                  className={`text-[10px] leading-none font-bold tracking-wide transition-colors ${
                    isActive ? 'text-rr-gradient' : 'text-zinc-400'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
