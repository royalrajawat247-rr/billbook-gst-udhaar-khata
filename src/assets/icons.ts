// Static ES imports so Vite bundles every existing icon and thumbnail directly
// into the production build with zero unbundled runtime paths.
// All files in src/assets/icons/ and src/assets/splash-emblem.png are byte-for-byte
// identical copies of the existing PNG assets.

import appAstrovani from './icons/app_astrovani.png';
import appDigitalSeva from './icons/app_digital_seva.png';
import appJobready from './icons/app_jobready.png';
import appMusiamp from './icons/app_musiamp.png';
import appPurepdf from './icons/app_purepdf.png';
import appQuicktools from './icons/app_quicktools.png';
import appRoyalLudo from './icons/app_royal_ludo.png';
import appRoyalVault from './icons/app_royal_vault.png';
import appRrHub from './icons/app_rr_hub.png';
import appStylishFonts from './icons/app_stylish_fonts.png';
import brandLedger from './icons/brand_ledger.png';
import mailSupport from './icons/mail_support.png';
import navBills from './icons/nav_bills.png';
import navKhata from './icons/nav_khata.png';
import navSettings from './icons/nav_settings.png';
import navTools from './icons/nav_tools.png';
import navVoice from './icons/nav_voice.png';
import proBackup from './icons/pro_backup.png';
import proGstBills from './icons/pro_gst_bills.png';
import proKhata from './icons/pro_khata.png';
import proUpiQr from './icons/pro_upi_qr.png';
import proVoice from './icons/pro_voice.png';
import setHaptic from './icons/set_haptic.png';
import setJson from './icons/set_json.png';
import setLanguage from './icons/set_language.png';
import setPwa from './icons/set_pwa.png';
import setShare from './icons/set_share.png';
import socialInstagram from './icons/social_instagram.png';
import socialTelegram from './icons/social_telegram.png';
import socialWhatsapp from './icons/social_whatsapp.png';
import splashEmblem from './splash-emblem.png';

export const APP_ICONS = {
  appAstrovani,
  appDigitalSeva,
  appJobready,
  appMusiamp,
  appPurepdf,
  appQuicktools,
  appRoyalLudo,
  appRoyalVault,
  appRrHub,
  appStylishFonts,
  brandLedger,
  mailSupport,
  navBills,
  navKhata,
  navSettings,
  navTools,
  navVoice,
  proBackup,
  proGstBills,
  proKhata,
  proUpiQr,
  proVoice,
  setHaptic,
  setJson,
  setLanguage,
  setPwa,
  setShare,
  socialInstagram,
  socialTelegram,
  socialWhatsapp,
  splashEmblem,
} as const;
