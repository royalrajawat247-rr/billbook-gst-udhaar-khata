import React from 'react';
import { Language } from '../types';
import {
  URL_JOBREADY,
  URL_PUREPDF,
  URL_ROYAL_VAULT,
  URL_DIGITAL_SEVA,
  URL_STYLISH_FONTS,
  URL_INSTAGRAM,
  URL_TELEGRAM,
  URL_WHATSAPP_CHANNEL,
} from '../constants/ecosystem';
import { APP_ICONS } from '../assets/icons';

interface EcosystemBoxesProps {
  lang: Language;
}

export const EcosystemBoxes: React.FC<EcosystemBoxesProps> = ({ lang }) => {
  const isHi = lang === 'hi';

  const socialChannels = [
    {
      name: 'Instagram',
      handle: '@rrtech_labs_official',
      cta: isHi ? 'फ़ॉलो ↗' : 'Follow ↗',
      url: URL_INSTAGRAM,
      iconSrc: APP_ICONS.socialInstagram,
      ringGradient: 'from-pink-500 via-orange-400 to-purple-500',
      borderClass: 'border-pink-500/30 hover:border-pink-400/60',
      pillClass: 'bg-pink-500/20 text-pink-200 border-pink-400/40',
    },
    {
      name: isHi ? 'टेलीग्राम चैनल' : 'Telegram Channel',
      handle: '@rrtechlabs_official',
      cta: isHi ? 'जुड़ें ↗' : 'Join ↗',
      url: URL_TELEGRAM,
      iconSrc: APP_ICONS.socialTelegram,
      ringGradient: 'from-sky-400 via-cyan-400 to-blue-500',
      borderClass: 'border-sky-500/30 hover:border-sky-400/60',
      pillClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    },
    {
      name: isHi ? 'व्हाट्सएप चैनल' : 'WhatsApp Channel',
      handle: 'RR Tech Labs Updates',
      cta: isHi ? 'जुड़ें ↗' : 'Join ↗',
      url: URL_WHATSAPP_CHANNEL,
      iconSrc: APP_ICONS.socialWhatsapp,
      ringGradient: 'from-emerald-400 via-teal-400 to-green-500',
      borderClass: 'border-emerald-500/30 hover:border-emerald-400/60',
      pillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    },
  ];

  // 5 / 5 Live Ecosystem Apps (never self-link BillBook inside BillBook)
  const liveApps = [
    {
      title: isHi ? 'JobReady CV मेकर' : 'JobReady CV Maker',
      subtitle: isHi ? 'रिज्यूमे और सीवी मेकर' : 'Resume & CV Maker',
      iconSrc: APP_ICONS.appJobready,
      link: URL_JOBREADY,
    },
    {
      title: isHi ? 'PurePDF स्कैनर और एडिटर' : 'PurePDF Scanner & Editor',
      subtitle: isHi ? 'ऑफ़लाइन पीडीएफ और डॉक्यूमेंट स्कैन' : 'Offline PDF & Document Scan',
      iconSrc: APP_ICONS.appPurepdf,
      link: URL_PUREPDF,
    },
    {
      title: isHi ? 'Royal Calculator वॉल्ट' : 'Royal Calculator Vault',
      subtitle: isHi ? 'कैलकुलेटर और सुरक्षित वॉल्ट' : 'Calculator & Secret Vault',
      iconSrc: APP_ICONS.appRoyalVault,
      link: URL_ROYAL_VAULT,
    },
    {
      title: 'RR Digital Seva',
      subtitle: isHi
        ? 'स्वतंत्र नागरिक गाइड (सरकारी वेबसाइट नहीं)'
        : 'Independent citizen guide (not a government site)',
      iconSrc: APP_ICONS.appDigitalSeva,
      link: URL_DIGITAL_SEVA,
    },
    {
      title: isHi ? 'Stylish Fonts व निकनेम' : 'Stylish Fonts & Nicknames',
      subtitle: isHi ? 'यूनिकोड बायो व फैंसी स्टाइल टेक्स्ट' : 'Fancy Unicode Fonts & Bio Studio',
      iconSrc: APP_ICONS.appStylishFonts,
      link: URL_STYLISH_FONTS,
    },
  ];

  const soonApps = [
    {
      title: 'MusiAmp',
      subtitle: isHi ? 'ऑफ़लाइन 3D ऑडियो व बास प्लेयर' : '3D Offline Music & Bass Pro',
      iconSrc: APP_ICONS.appMusiamp,
    },
    {
      title: 'AstroVani: Desi Tarot & Kundli AI',
      subtitle: isHi ? 'टैरो और कुंडली मार्गदर्शन' : 'Desi Tarot & Kundli AI',
      iconSrc: APP_ICONS.appAstrovani,
    },
    {
      title: 'RR QuickTools Hub',
      subtitle: isHi ? 'दैनिक ऑफ़लाइन यूटिलिटी पैक्स' : 'Offline Daily Utilities Hub',
      iconSrc: APP_ICONS.appQuicktools,
    },
    {
      title: 'Royal Ludo: Apex Edition',
      subtitle: isHi ? '3D बोर्ड गेम अनुभव' : '3D Classic Board Game',
      iconSrc: APP_ICONS.appRoyalLudo,
    },
  ];

  return (
    <div className="space-y-3">
      {/* BOX 1: OFFICIAL SOCIAL CHANNELS (Dark Neon-Ring Verified Block) */}
      <section
        aria-label="Official Social Channels"
        className="glass-panel rounded-2xl p-3 sm:p-3.5 border border-zinc-800/90 text-zinc-100"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-zinc-800/90 mb-2.5">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
              {isHi ? 'आधिकारिक सोशल नेटवर्क' : 'Official Social Networks'}
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-rr-gradient truncate">
              {isHi ? 'आधिकारिक सोशल चैनल्स' : 'Official Social Channels'}
            </h3>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 font-bold border border-cyan-400/35 flex-shrink-0 whitespace-nowrap">
            {isHi ? 'सत्यापित ↗' : 'Verified ↗'}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {socialChannels.map((ch) => (
            <div
              key={ch.name}
              className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#07080d]/90 border transition ${ch.borderClass}`}
            >
              <a
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                }}
                className="flex items-center gap-2.5 min-w-0 flex-1 no-underline"
              >
                <div
                  className={`p-[1.5px] rounded-xl bg-gradient-to-br ${ch.ringGradient} shadow-md flex-shrink-0`}
                >
                  <img
                    src={ch.iconSrc}
                    alt={ch.name}
                    width={38}
                    height={38}
                    loading="eager"
                    decoding="sync"
                    className="w-[38px] h-[38px] rounded-[10px] object-cover bg-[#000000] block"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block truncate">{ch.name}</span>
                  <span className="text-[10px] text-zinc-400 font-mono block truncate">
                    {ch.handle}
                  </span>
                </div>
              </a>

              <a
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                }}
                className={`text-[11px] px-3 py-1 rounded-full font-bold border flex-shrink-0 whitespace-nowrap no-underline transition hover:brightness-110 active:scale-95 ${ch.pillClass}`}
              >
                {ch.cta}
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* BOX 2: OUR ECOSYSTEM LIVE APPS (5 / 5 Live + 4 Soon) */}
      <section
        aria-label="Our Ecosystem Live Apps"
        className="glass-panel rounded-2xl p-3 sm:p-3.5 border border-zinc-800/90 text-zinc-100"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-zinc-800/90 mb-2.5">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-rr-gradient truncate">
              {isHi ? 'हमारा इकोसिस्टम लाइव ऐप्स' : 'Our Ecosystem Live Apps'}
            </h3>
            <p className="text-[10px] text-zinc-400 truncate">
              {isHi ? 'आरआर टेक लैब्स आधिकारिक ऐप सूट' : 'RR Tech Labs Official Studio Suite'}
            </p>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex-shrink-0 whitespace-nowrap">
            {isHi ? '5 / 5 लाइव' : '5 / 5 Live'}
          </span>
        </div>

        {/* 5 Live Clickable Apps */}
        <div className="space-y-2">
          {liveApps.map((app) => (
            <a
              key={app.title}
              href={app.link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#07080d]/90 hover:bg-zinc-900/90 border border-zinc-800/90 hover:border-emerald-500/45 transition no-underline"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={app.iconSrc}
                  alt={app.title}
                  width={38}
                  height={38}
                  loading="eager"
                  decoding="sync"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] border border-zinc-800 flex-shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white leading-tight truncate">
                    {app.title}
                  </div>
                  <div className="text-[10px] text-zinc-400 leading-tight mt-0.5 line-clamp-2">
                    {app.subtitle}
                  </div>
                </div>
              </div>
              <span className="text-[10px] px-2.5 py-1 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex-shrink-0 whitespace-nowrap">
                Live ↗
              </span>
            </a>
          ))}

          {/* 4 Upcoming Studio Apps */}
          {soonApps.map((app) => (
            <div
              key={app.title}
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#05060a]/85 border border-zinc-800/70"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={app.iconSrc}
                  alt={app.title}
                  width={38}
                  height={38}
                  loading="eager"
                  decoding="sync"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] border border-zinc-800 flex-shrink-0"
                />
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
      </section>
    </div>
  );
};
