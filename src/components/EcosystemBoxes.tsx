import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { Language } from '../types';
import {
  URL_JOBREADY,
  URL_PUREPDF,
  URL_ROYAL_VAULT,
  URL_DIGITAL_SEVA,
  URL_INSTAGRAM,
  URL_TELEGRAM,
} from '../constants/ecosystem';
import {
  InstagramGlyph,
  TelegramGlyph,
  JobReadyCVSvg,
  PurePDFScannerSvg,
  RoyalVaultSvg,
  RRDigitalSevaSvg,
  RRPortfolioHubSvg,
  MusiAmpSvg,
  AstroVaniSvg,
  RoyalGuardSvg,
  RRQuickToolsSvg,
  RoyalLudoSvg,
} from './AppIcons';

interface EcosystemBoxesProps {
  lang: Language;
}

export const EcosystemBoxes: React.FC<EcosystemBoxesProps> = ({ lang }) => {
  const isHi = lang === 'hi';

  const liveApps = [
    {
      title: isHi ? 'JobReady CV मेकर' : 'JobReady CV Maker',
      subtitle: isHi ? 'रिज्यूमे और सीवी मेकर' : 'Resume & CV Maker',
      iconComponent: <JobReadyCVSvg />,
      link: URL_JOBREADY,
    },
    {
      title: isHi ? 'PurePDF स्कैनर और एडिटर' : 'PurePDF Scanner & Editor',
      subtitle: isHi ? 'ऑफ़लाइन पीडीएफ और डॉक्यूमेंट स्कैन' : 'Offline PDF & Document Scan',
      iconComponent: <PurePDFScannerSvg />,
      link: URL_PUREPDF,
    },
    {
      title: isHi ? 'Royal Calculator वॉल्ट' : 'Royal Calculator Vault',
      subtitle: isHi ? 'कैलकुलेटर और सुरक्षित वॉल्ट' : 'Calculator & Secret Vault',
      iconComponent: <RoyalVaultSvg />,
      link: URL_ROYAL_VAULT,
    },
    {
      title: isHi ? 'RR Digital Seva' : 'RR Digital Seva',
      subtitle: isHi
        ? 'स्वतंत्र नागरिक गाइड (सरकारी वेबसाइट नहीं)'
        : 'Independent citizen guide (not a government site)',
      iconComponent: <RRDigitalSevaSvg />,
      link: URL_DIGITAL_SEVA,
    },
  ];

  const soonApps = [
    {
      title: 'RR Tech Labs Portfolio Hub',
      subtitle: isHi ? 'सभी प्रोजेक्ट्स और रिलीज़ पोर्टल' : 'All Studio Apps & Releases',
      iconComponent: <RRPortfolioHubSvg />,
    },
    {
      title: 'MusiAmp: 3D Offline Music & Bass Pro',
      subtitle: isHi ? 'ऑफ़लाइन 3D ऑडियो व बास प्लेयर' : 'Offline 3D Audio & Bass Player',
      iconComponent: <MusiAmpSvg />,
    },
    {
      title: 'AstroVani: Desi Tarot & Kundli AI',
      subtitle: isHi ? 'टैरो और कुंडली मार्गदर्शन' : 'Desi Tarot & Kundli AI',
      iconComponent: <AstroVaniSvg />,
    },
    {
      title: 'Royal Guard: 3D Voice & Smart Lock',
      subtitle: isHi ? 'वॉयस और स्मार्ट सुरक्षा लॉक' : '3D Voice & Smart Lock',
      iconComponent: <RoyalGuardSvg />,
    },
    {
      title: 'RR QuickTools Hub',
      subtitle: isHi ? 'दैनिक ऑफ़लाइन यूटिलिटी पैक्स' : 'Offline Daily Utilities Hub',
      iconComponent: <RRQuickToolsSvg />,
    },
    {
      title: 'Royal Ludo: Apex Edition',
      subtitle: isHi ? '3D बोर्ड गेम अनुभव' : '3D Classic Board Game',
      iconComponent: <RoyalLudoSvg />,
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* BOX 1: OFFICIAL SOCIAL CHANNELS (2 Full-Width Vertical Rows) */}
      <div className="glass-panel rounded-2xl p-3 sm:p-3.5 border border-zinc-800/90 text-zinc-100">
        <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles width={16} height={16} className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              {isHi ? 'आधिकारिक सोशल चैनल्स' : 'Official Social Channels'}
            </h3>
          </div>
          <ShieldCheck width={16} height={16} className="w-4 h-4 text-cyan-400 flex-shrink-0" />
        </div>

        <div className="flex flex-col gap-2">
          {/* Row 1: Instagram */}
          <a
            href={URL_INSTAGRAM}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800/80 border border-pink-500/25 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <InstagramGlyph size={32} className="w-8 h-8 flex-shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-white block truncate">Instagram</span>
                <span className="text-[10px] text-zinc-400 font-mono block truncate">
                  @rrtechlabs_official
                </span>
              </div>
            </div>
            <span className="text-[11px] px-3 py-1 rounded-full bg-pink-500/20 text-pink-300 font-bold border border-pink-500/35 flex-shrink-0 whitespace-nowrap">
              {isHi ? 'फ़ॉलो ↗' : 'Follow ↗'}
            </span>
          </a>

          {/* Row 2: Telegram */}
          <a
            href={URL_TELEGRAM}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800/80 border border-cyan-500/25 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <TelegramGlyph size={32} className="w-8 h-8 flex-shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-white block truncate">Telegram</span>
                <span className="text-[10px] text-zinc-400 block truncate">
                  {isHi ? 'RR फ्री टेक और AI टूल्स' : 'RR Free Tech & AI Tools'}
                </span>
              </div>
            </div>
            <span className="text-[11px] px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/35 flex-shrink-0 whitespace-nowrap">
              {isHi ? 'जुड़ें ↗' : 'Join ↗'}
            </span>
          </a>
        </div>
      </div>

      {/* BOX 2: OUR ECOSYSTEM LIVE APPS (4 Live + 6 Soon) */}
      <div className="glass-panel rounded-2xl p-3 sm:p-3.5 border border-zinc-800/90 text-zinc-100">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-zinc-800 mb-2.5">
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              {isHi ? 'हमारा इकोसिस्टम लाइव ऐप्स' : 'Our Ecosystem Live Apps'}
            </h3>
            <p className="text-[10px] text-zinc-400 truncate">
              {isHi ? 'आरआर टेक लैब्स ऐप्स व प्रोजेक्ट्स' : 'RR Tech Labs Official Studio Suite'}
            </p>
          </div>
          <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex-shrink-0 whitespace-nowrap">
            {isHi ? '4 / 4 लाइव' : '4 / 4 Live'}
          </span>
        </div>

        {/* 4 Live Clickable Apps */}
        <div className="space-y-2">
          {liveApps.map((app) => (
            <a
              key={app.title}
              href={app.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-zinc-900/75 hover:bg-zinc-800/85 border border-zinc-800/90 hover:border-emerald-500/40 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {app.iconComponent}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white leading-tight truncate">
                    {app.title}
                  </div>
                  <div className="text-[10px] text-zinc-400 leading-tight mt-0.5 line-clamp-2">
                    {app.subtitle}
                  </div>
                </div>
              </div>
              <span className="text-[10px] px-2.5 py-1 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/35 flex-shrink-0 whitespace-nowrap">
                Live ↗
              </span>
            </a>
          ))}

          {/* 6 In-Progress Items (Non-clickable Soon badges) */}
          {soonApps.map((app) => (
            <div
              key={app.title}
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-zinc-950/60 border border-zinc-800/70"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {app.iconComponent}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-200 leading-tight truncate">
                    {app.title}
                  </div>
                  <div className="text-[10px] text-zinc-500 leading-tight mt-0.5 truncate">
                    {app.subtitle}
                  </div>
                </div>
              </div>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex-shrink-0 whitespace-nowrap">
                {isHi ? 'जल्द' : 'Soon'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
