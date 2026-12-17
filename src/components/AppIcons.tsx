import React from 'react';

export const InstagramGlyph: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-6 h-6',
  size = 24,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <radialGradient id="igGrad" cx="20%" cy="105%" r="120%">
        <stop offset="0%" stopColor="#fdf497" />
        <stop offset="10%" stopColor="#fdf497" />
        <stop offset="45%" stopColor="#fd5949" />
        <stop offset="65%" stopColor="#d6249f" />
        <stop offset="90%" stopColor="#285AEB" />
      </radialGradient>
      <linearGradient id="igSheen" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#igGrad)" />
    <rect width="48" height="48" rx="12" fill="url(#igSheen)" />
    <rect x="10" y="10" width="28" height="28" rx="8" stroke="#ffffff" strokeWidth="3" />
    <circle cx="24" cy="24" r="7" stroke="#ffffff" strokeWidth="3" />
    <circle cx="32" cy="16" r="2" fill="#ffffff" />
  </svg>
);

export const TelegramGlyph: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-6 h-6',
  size = 24,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="tgGrad" x1="24" y1="0" x2="24" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#2AABEE" />
        <stop offset="100%" stopColor="#229ED9" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#tgGrad)" />
    <path
      d="M11 23.5L35 14L30 33L22.5 27.5L19 31L18 24.5L11 23.5Z"
      fill="#ffffff"
      fillRule="evenodd"
      clipRule="evenodd"
    />
    <path d="M22.5 27.5L29 20L18.5 24.5L22.5 27.5Z" fill="#D2EBF8" />
  </svg>
);

export const JobReadyCVSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="cvBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1e3a8a" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="goldRibbon" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#cvBg)" />
    <rect x="10" y="8" width="28" height="32" rx="4" fill="#f8fafc" />
    <path d="M30 8L38 16H32C30.8954 16 30 15.1046 30 14V8Z" fill="#cbd5e1" />
    <path d="M10 12C10 9.79086 11.7909 8 14 8H30V15H10V12Z" fill="#2563eb" />
    <circle cx="16" cy="20" r="3" fill="#3b82f6" stroke="#ffffff" strokeWidth="1" />
    <rect x="22" y="18" width="12" height="2" rx="1" fill="#64748b" />
    <rect x="22" y="22" width="8" height="1.5" rx="0.75" fill="#94a3b8" />
    <rect x="13" y="26" width="22" height="1.5" rx="0.75" fill="#94a3b8" />
    <rect x="13" y="30" width="18" height="1.5" rx="0.75" fill="#94a3b8" />
    <rect x="13" y="34" width="14" height="1.5" rx="0.75" fill="#94a3b8" />
    <circle cx="31" cy="33" r="4.5" fill="url(#goldRibbon)" />
    <path d="M31 30.5L32 32.5L34 32.5L32.5 33.5L33 35.5L31 34.5L29 35.5L29.5 33.5L28 32.5L30 32.5L31 30.5Z" fill="#78350f" />
  </svg>
);

export const PurePDFScannerSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="pdfBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#b91c1c" />
        <stop offset="100%" stopColor="#450a0a" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#pdfBg)" />
    <rect x="11" y="9" width="26" height="30" rx="3.5" fill="#ffffff" />
    <rect x="14" y="13" width="12" height="4" rx="1" fill="#ef4444" />
    <path d="M15 21H18V18" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
    <path d="M33 21H30V18" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
    <path d="M15 31H18V34" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
    <path d="M33 31H30V34" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
    <line x1="14" y1="26" x2="34" y2="26" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />
    <line x1="14" y1="26" x2="34" y2="26" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

export const RoyalVaultSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="vaultBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#78350f" />
      </linearGradient>
      <radialGradient id="doorGrad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="70%" stopColor="#1e293b" />
        <stop offset="100%" stopColor="#0f172a" />
      </radialGradient>
      <linearGradient id="goldRim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#vaultBg)" />
    <circle cx="24" cy="24" r="16" fill="url(#doorGrad)" stroke="url(#goldRim)" strokeWidth="2.5" />
    <circle cx="24" cy="11" r="1.2" fill="#fef08a" />
    <circle cx="24" cy="37" r="1.2" fill="#fef08a" />
    <circle cx="11" cy="24" r="1.2" fill="#fef08a" />
    <circle cx="37" cy="24" r="1.2" fill="#fef08a" />
    <circle cx="24" cy="24" r="8" fill="url(#goldRim)" stroke="#ffffff" strokeWidth="1.5" />
    <circle cx="24" cy="24" r="3" fill="#0f172a" />
    <line x1="24" y1="16" x2="24" y2="24" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
    <line x1="24" y1="24" x2="31" y2="28" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
    <line x1="24" y1="24" x2="17" y2="28" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
    <circle cx="33" cy="15" r="1.5" fill="#22c55e" />
  </svg>
);

export const RRDigitalSevaSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="sevaBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0d9488" />
        <stop offset="100%" stopColor="#115e59" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#sevaBg)" />
    <rect x="12" y="10" width="24" height="28" rx="4" fill="#ffffff" />
    <rect x="12" y="10" width="24" height="6" fill="#f97316" />
    <rect x="12" y="16" width="24" height="6" fill="#ffffff" />
    <rect x="12" y="22" width="24" height="6" fill="#16a34a" />
    <circle cx="24" cy="19" r="2.8" stroke="#1e3a8a" strokeWidth="1" fill="none" />
    <path d="M16 28V36M32 28V36M24 28V36" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" />
    <path d="M14 38H34" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const RRPortfolioHubSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="portBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6d28d9" />
        <stop offset="100%" stopColor="#1e1b4b" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#portBg)" />
    <rect x="10" y="15" width="28" height="21" rx="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
    <path d="M18 15V12C18 10.9 18.9 10 20 10H28C29.1 10 30 10.9 30 12V15" stroke="#fde047" strokeWidth="2" />
    <circle cx="24" cy="25.5" r="4" fill="#fbbf24" />
  </svg>
);

export const MusiAmpSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="musiBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#db2777" />
        <stop offset="100%" stopColor="#311042" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#musiBg)" />
    <circle cx="24" cy="24" r="13" fill="#09090b" stroke="#f472b6" strokeWidth="2" />
    <circle cx="24" cy="24" r="7" fill="#ec4899" fillOpacity="0.25" stroke="#22d3ee" strokeWidth="1.5" />
    <path d="M21 19V29L30 24L21 19Z" fill="#ffffff" />
  </svg>
);

export const RoyalLudoSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="ludoBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7e22ce" />
        <stop offset="100%" stopColor="#3b0764" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#ludoBg)" />
    <rect x="10" y="10" width="13" height="13" rx="3" fill="#ef4444" />
    <rect x="25" y="10" width="13" height="13" rx="3" fill="#22c55e" />
    <rect x="10" y="25" width="13" height="13" rx="3" fill="#eab308" />
    <rect x="25" y="25" width="13" height="13" rx="3" fill="#3b82f6" />
    <rect x="18" y="18" width="12" height="12" rx="2.5" fill="#f8fafc" stroke="#1e1b4b" strokeWidth="1" />
    <circle cx="21" cy="21" r="1" fill="#dc2626" />
    <circle cx="27" cy="21" r="1" fill="#1e1b4b" />
    <circle cx="24" cy="24" r="1" fill="#1e1b4b" />
    <circle cx="21" cy="27" r="1" fill="#1e1b4b" />
    <circle cx="27" cy="27" r="1" fill="#1e1b4b" />
  </svg>
);

export const AstroVaniSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <radialGradient id="astroBg" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#4c1d95" />
        <stop offset="100%" stopColor="#0f0728" />
      </radialGradient>
      <linearGradient id="goldAstro" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="100%" stopColor="#f59e0b" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#astroBg)" />
    <circle cx="24" cy="24" r="15" stroke="url(#goldAstro)" strokeWidth="1.5" strokeDasharray="3 2" />
    <circle cx="24" cy="24" r="10" stroke="#a855f7" strokeWidth="1" />
    <path d="M15 24C15 24 19 18 24 18C29 18 33 24 33 24C33 24 29 30 24 30C19 30 15 24 15 24Z" fill="#1e1b4b" stroke="url(#goldAstro)" strokeWidth="1.5" />
    <circle cx="24" cy="24" r="3.5" fill="url(#goldAstro)" />
    <circle cx="24" cy="24" r="1.5" fill="#3b0764" />
    <path d="M24 10V14M24 34V38M10 24H14M34 24H38" stroke="url(#goldAstro)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const RRQuickToolsSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="toolBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0284c7" />
        <stop offset="100%" stopColor="#0369a1" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#toolBg)" />
    <path d="M16 13L24 21M32 13L24 21M24 21L15 35L19 37L27 25" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="16" cy="14" r="3" stroke="#f8fafc" strokeWidth="2" />
    <circle cx="32" cy="14" r="3" stroke="#f8fafc" strokeWidth="2" />
    <path d="M26 18L21 27H27L22 34" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const RoyalGuardSvg: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex-shrink-0"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="guardBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="shieldCyan" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#guardBg)" />
    <path
      d="M24 10L35 15V24C35 31 29 36 24 38C19 36 13 31 13 24V15L24 10Z"
      fill="#1e293b"
      stroke="url(#shieldCyan)"
      strokeWidth="2.5"
    />
    <circle cx="24" cy="22" r="3" fill="#38bdf8" />
    <path d="M22.5 24H25.5L26.5 29H21.5L22.5 24Z" fill="#38bdf8" />
    <circle cx="24" cy="22" r="1.5" fill="#0f172a" />
  </svg>
);
