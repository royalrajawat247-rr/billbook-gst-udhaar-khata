import React from 'react';
import { Receipt, BookOpen, Wrench, Settings, Mic } from 'lucide-react';
import { Language } from '../types';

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

  const tabs: Array<{ id: TabType; label: string; icon: React.ReactNode }> = [
    {
      id: 'bills',
      label: isHi ? 'बिल' : 'Bills',
      icon: <Receipt width={16} height={16} className="w-4 h-4" />,
    },
    {
      id: 'khata',
      label: isHi ? 'खाता' : 'Khata',
      icon: <BookOpen width={16} height={16} className="w-4 h-4" />,
    },
    {
      id: 'tools',
      label: isHi ? 'टूल्स' : 'Tools',
      icon: <Wrench width={16} height={16} className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: isHi ? 'सेटिंग्स' : 'Settings',
      icon: <Settings width={16} height={16} className="w-4 h-4" />,
    },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 h-[52px] glass-panel border-t border-zinc-800/90 px-2 py-0 no-print"
      aria-label="Main Navigation"
    >
      <div className="max-w-md mx-auto h-full flex items-center justify-between relative">
        {tabs.slice(0, 2).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive ? 'text-cyan-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
              aria-label={tab.label}
            >
              <div className={`px-2 py-0.5 rounded-lg transition ${isActive ? 'bg-cyan-500/15' : ''}`}>
                {tab.icon}
              </div>
              <span className={`text-[10px] leading-none font-semibold tracking-wide ${isActive ? 'text-cyan-400' : 'text-zinc-400'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}

        {/* Floating Center 40x40 3D Metallic Amber-Gold Voice Sphere (10px above bar) */}
        <div className="relative -top-2.5 flex flex-col items-center px-1">
          <button
            onClick={onOpenVoice}
            className="w-10 h-10 rounded-full voice-orb-3d text-zinc-950 flex items-center justify-center border border-amber-200/60 focus:outline-none focus:ring-2 focus:ring-amber-400"
            aria-label="Voice Quick Entry"
            title="Voice Quick Entry"
          >
            <Mic width={16} height={16} className="w-4 h-4" />
          </button>
          <span className="text-[10px] leading-none font-bold text-amber-400 tracking-wide mt-0.5">
            {isHi ? 'वॉयस' : 'Voice'}
          </span>
        </div>

        {tabs.slice(2).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive ? 'text-cyan-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
              aria-label={tab.label}
            >
              <div className={`px-2 py-0.5 rounded-lg transition ${isActive ? 'bg-cyan-500/15' : ''}`}>
                {tab.icon}
              </div>
              <span className={`text-[10px] leading-none font-semibold tracking-wide ${isActive ? 'text-cyan-400' : 'text-zinc-400'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
