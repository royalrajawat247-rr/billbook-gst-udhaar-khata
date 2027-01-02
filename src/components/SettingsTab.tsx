import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Store,
  Download,
  Upload,
  Copy,
  Check,
  Send,
  Sparkles,
  ShieldCheck,
  X,
  AlertTriangle,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import {
  Bill,
  CashbookEntry,
  CatalogItem,
  Customer,
  ExpenseEntry,
  KhataTransaction,
  Language,
  ShopProfile,
  StaffMember,
  Supplier,
  SupplierTransaction,
} from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  SUPPORT_EMAIL,
  URL_INSTAGRAM,
  URL_RR_WEBSITE,
  URL_TELEGRAM,
  URL_WHATSAPP_CHANNEL,
} from '../constants/ecosystem';
import { EcosystemBoxes } from './EcosystemBoxes';
import { DEFAULT_OVERDUE_CREDIT_THRESHOLD, resolveOverdueCreditThreshold } from '../utils/khata';
import { APP_ICONS } from '../assets/icons';

interface SupportTicketRecord {
  id: string;
  category: 'Bug Report' | 'GST / Bill Help' | 'Display / UI' | 'General Help';
  subject: string;
  details: string;
  createdAt: string;
}

const TICKETS_STORAGE_KEY = 'rr_support_tickets_v1';

interface SettingsTabProps {
  shop: ShopProfile;
  bills: Bill[];
  customers: Customer[];
  transactions: KhataTransaction[];
  catalog?: CatalogItem[];
  suppliers?: Supplier[];
  supplierTxs?: SupplierTransaction[];
  cashbook?: CashbookEntry[];
  staff?: StaffMember[];
  expenses?: ExpenseEntry[];
  lang: Language;
  hapticEnabled: boolean;
  onUpdateShop: (shop: ShopProfile) => void;
  onToggleHaptic: () => void;
  onToggleLanguage: () => void;
  onBackupExported?: () => void;
  onRestoreData: (data: {
    shop?: ShopProfile;
    bills?: Bill[];
    customers?: Customer[];
    transactions?: KhataTransaction[];
    catalog?: CatalogItem[];
    suppliers?: Supplier[];
    supplierTxs?: SupplierTransaction[];
    cashbook?: CashbookEntry[];
    staff?: StaffMember[];
    expenses?: ExpenseEntry[];
  }) => void;
  onClearAllData?: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  shop,
  bills,
  customers,
  transactions,
  catalog = [],
  suppliers = [],
  supplierTxs = [],
  cashbook = [],
  staff = [],
  expenses = [],
  lang,
  hapticEnabled,
  onUpdateShop,
  onToggleHaptic,
  onToggleLanguage,
  onBackupExported,
  onRestoreData,
  onClearAllData,
}) => {
  const isHi = lang === 'hi';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);

  // Shop Profile state
  const [shopName, setShopName] = useState(shop.shopName || '');
  const [ownerName, setOwnerName] = useState(shop.ownerName || '');
  const [phone, setPhone] = useState(shop.phone || '');
  const [address, setAddress] = useState(shop.address || '');
  const [gstin, setGstin] = useState(shop.gstin || '');
  const [invoicePrefix, setInvoicePrefix] = useState(shop.invoicePrefix || '');
  const [upiId, setUpiId] = useState(shop.upiId || '');
  const [termsAndConditions, setTermsAndConditions] = useState(shop.termsAndConditions || '');
  const [overdueCreditThreshold, setOverdueCreditThreshold] = useState(
    String(resolveOverdueCreditThreshold(shop.overdueCreditThreshold))
  );
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Email Copy & Support Ticket Modal State
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [ticketCategory, setTicketCategory] =
    useState<SupportTicketRecord['category']>('Bug Report');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDetails, setTicketDetails] = useState('');
  const [ticketSavedBanner, setTicketSavedBanner] = useState<string | null>(null);
  const [savedTicketsCount, setSavedTicketsCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  });

  // Legal, Trust & Company Disclosure Hub Accordion + Clear Data Modal State
  const [openDisclosureId, setOpenDisclosureId] = useState<string | null>(null);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  // PWA Install Hook
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installTip, setInstallTip] = useState<string | null>(null);

  useEffect(() => {
    if (!isTicketModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTicketModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTicketModalOpen]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedThreshold = parseFloat(overdueCreditThreshold);
    const cleanThreshold = resolveOverdueCreditThreshold(
      Number.isFinite(parsedThreshold) && parsedThreshold >= 0
        ? parsedThreshold
        : DEFAULT_OVERDUE_CREDIT_THRESHOLD
    );
    setOverdueCreditThreshold(String(cleanThreshold));
    onUpdateShop({
      shopName: shopName.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      gstin: gstin.trim().toUpperCase(),
      invoicePrefix: invoicePrefix.trim(),
      upiId: upiId.trim(),
      termsAndConditions: termsAndConditions.trim(),
      overdueCreditThreshold: cleanThreshold,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  // JSON Backup Export
  const handleExportJSON = () => {
    const backupData = {
      app: 'BillBook: GST & Udhaar Khata',
      version: '3.0.0',
      exportedAt: new Date().toISOString(),
      shop: {
        shopName,
        ownerName,
        phone,
        address,
        gstin,
        invoicePrefix,
        upiId,
        termsAndConditions,
        overdueCreditThreshold: resolveOverdueCreditThreshold(parseFloat(overdueCreditThreshold)),
      },
      bills,
      customers,
      transactions,
      catalog,
      suppliers,
      supplierTxs,
      cashbook,
      staff,
      expenses,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rr_khata_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onBackupExported?.();
    setBackupFeedback(isHi ? 'बैकअप JSON डाउनलोड हो गया' : 'Backup JSON downloaded');
    setTimeout(() => setBackupFeedback(null), 3000);
  };

  // JSON Restore Import
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (!parsed || typeof parsed !== 'object') {
          setBackupFeedback(isHi ? 'अमान्य बैकअप फ़ाइल!' : 'Invalid backup JSON file!');
          setTimeout(() => setBackupFeedback(null), 3500);
          return;
        }

        onRestoreData(parsed);
        if (parsed.shop) {
          setShopName(parsed.shop.shopName || '');
          setOwnerName(parsed.shop.ownerName || '');
          setPhone(parsed.shop.phone || '');
          setAddress(parsed.shop.address || '');
          setGstin(parsed.shop.gstin || '');
          setInvoicePrefix(parsed.shop.invoicePrefix || '');
          setUpiId(parsed.shop.upiId || '');
          setTermsAndConditions(parsed.shop.termsAndConditions || '');
          setOverdueCreditThreshold(
            String(resolveOverdueCreditThreshold(parsed.shop.overdueCreditThreshold))
          );
        }
        setBackupFeedback(isHi ? 'बैकअप सफलतापूर्वक पुनर्स्थापित हुआ!' : 'Data restored successfully!');
        setTimeout(() => setBackupFeedback(null), 3500);
      } catch {
        setBackupFeedback(isHi ? 'फ़ाइल पढ़ने में त्रुटि!' : 'Error reading backup file!');
        setTimeout(() => setBackupFeedback(null), 3500);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(SUPPORT_EMAIL);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const [shareCopied, setShareCopied] = useState(false);

  const handleShareApp = () => {
    if (navigator.share) {
      navigator
        .share({
          title: 'BillBook: GST & Udhaar Khata • by RR Tech Labs',
          text: 'Compact, 100% offline billing & udhaar khata with 3D engine and exact UPI QR!',
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  };

  const handleSubmitTicket = (e: React.FormEvent, launchMailto: boolean) => {
    e.preventDefault();
    const cleanSub = ticketSubject.trim();
    const cleanDet = ticketDetails.trim();
    if (!cleanSub || !cleanDet) return;

    const record: SupportTicketRecord = {
      id: 'TKT-' + Date.now().toString().slice(-6),
      category: ticketCategory,
      subject: cleanSub,
      details: cleanDet,
      createdAt: new Date().toISOString(),
    };

    try {
      const existingRaw = localStorage.getItem(TICKETS_STORAGE_KEY);
      const existing: SupportTicketRecord[] = existingRaw ? JSON.parse(existingRaw) : [];
      const next = Array.isArray(existing) ? [record, ...existing].slice(0, 25) : [record];
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(next));
      setSavedTicketsCount(next.length);
    } catch {}

    if (launchMailto) {
      const subjectEnc = encodeURIComponent(`[BillBook ${record.category}] ${cleanSub}`);
      const bodyEnc = encodeURIComponent(
        `Ticket ID: ${record.id}\nCategory: ${record.category}\nApp: BillBook v3.0\n\n${cleanDet}`
      );
      const a = document.createElement('a');
      a.href = `mailto:${SUPPORT_EMAIL}?subject=${subjectEnc}&body=${bodyEnc}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    setTicketSavedBanner(
      isHi
        ? `टिकट ${record.id} सुरक्षित किया गया`
        : `Ticket ${record.id} saved locally`
    );
    setTicketSubject('');
    setTicketDetails('');
    setTimeout(() => {
      setTicketSavedBanner(null);
      setIsTicketModalOpen(false);
    }, 1500);
  };

  const handleConfirmClearLocalRecords = () => {
    setShopName('');
    setOwnerName('');
    setPhone('');
    setAddress('');
    setGstin('');
    setInvoicePrefix('');
    setUpiId('');
    setTermsAndConditions('');
    setOverdueCreditThreshold(String(DEFAULT_OVERDUE_CREDIT_THRESHOLD));
    setSavedTicketsCount(0);
    onClearAllData?.();
    setIsClearModalOpen(false);
  };

  const faqs = [
    {
      q: isHi ? 'क्या मेरा बिल और खाता डेटा सुरक्षित व ऑफ़लाइन है?' : 'Is my data 100% offline and secure?',
      a: isHi
        ? 'हाँ, 100% ऑफ़लाइन! कोई लॉगिन या सर्वर डेटाबेस नहीं है। सारा डेटा सीधे आपके फ़ोन के स्थानीय स्टोरेज में रहता है। आप जब चाहें JSON बैकअप डाउनलोड कर सकते हैं।'
        : 'Yes, 100% offline! There are zero cloud servers or logins. All your invoices and khata records stay strictly on your device inside localStorage.',
    },
    {
      q: isHi ? 'सटीक UPI QR कोड कैसे काम करता है?' : 'How does the exact-amount UPI QR work?',
      a: isHi
        ? 'सेटिंग्स में अपनी UPI ID दर्ज करें। जब भी आप बिल बनाते हैं, ग्राहक के लिए ठीक उतनी ही राशि का QR कोड जनरेट होता है, जिसे GPay, PhonePe, Paytm से स्कैन करके भुगतान किया जा सकता है।'
        : 'Save your UPI ID in Settings. The app dynamically encodes your merchant UPI ID and exact bill amount into the QR code for seamless GPay, PhonePe, and Paytm scans.',
    },
    {
      q: isHi ? 'व्हाट्सएप पर बिल और तगादा कैसे भेजें?' : 'How do WhatsApp invoices and payment reminders work?',
      a: isHi
        ? 'प्रत्येक बिल और ग्राहक खाते पर 1-टैप व्हाट्सएप और PDF शेयर बटन उपलब्ध है, जो स्वतः ही विनम्र हिंदी या इंग्लिश संदेश, PDF रसीद और आपकी UPI लिंक तैयार कर देता है।'
        : 'Every bill and customer card has 1-tap WhatsApp Text and WhatsApp + PDF actions that prepare a formatted summary, UPI pay link, and attachable PDF invoice snippet.',
    },
    {
      q: isHi ? 'फ़ोन बदलने पर डेटा कैसे ट्रांसफर करें?' : 'How to transfer data when changing phones?',
      a: isHi
        ? 'सेटिंग्स में "JSON बैकअप डाउनलोड" पर टैप करें। नई डिवाइस में इसी ऐप को खोलकर "बैकअप रिस्टोर" से उस फ़ाइल को अपलोड करें।'
        : 'Tap "Export JSON Backup" to save your records. On your new phone, open the app and tap "Restore from JSON" to import.',
    },
  ];

  const disclosureItems = [
    {
      id: 'privacy',
      iconSrc: APP_ICONS.proBackup,
      ring: 'from-emerald-400 to-cyan-500',
      title: isHi ? '100% ऑन-डिवाइस प्राइवेसी पॉलिसी' : '100% On-Device Privacy Policy',
      subtitle: isHi ? 'प्रभावी तिथि: 29 दिसंबर 2026' : 'Effective Date: December 29, 2026',
      content: (
        <div className="space-y-1.5 text-[11px] text-zinc-300 leading-relaxed">
          <p className="text-zinc-400 font-mono text-[10px]">
            {isHi ? 'प्रभावी तिथि: 29 दिसंबर 2026' : 'Effective Date: December 29, 2026'} • {SUPPORT_EMAIL}
          </p>
          <p>
            🔒 <strong>{isHi ? 'शून्य क्लाउड ट्रैकिंग:' : 'Zero Cloud Tracking:'}</strong>{' '}
            {isHi
              ? 'BillBook: GST & Udhaar Khata किसी भी बाहरी सर्वर पर आपके बिल, ग्राहक नाम, फोन नंबर या खाता प्रविष्टियाँ कभी अपलोड या साझा नहीं करता।'
              : 'BillBook: GST & Udhaar Khata never transmits, tracks, or uploads your customer ledger records, invoices, or shop profile to any external server.'}
          </p>
          <p>
            🛡️ <strong>{isHi ? 'आपका डेटा, आपका नियंत्रण:' : 'Local Device Ownership:'}</strong>{' '}
            {isHi
              ? 'सभी बिल, स्टॉक व खाता रिकॉर्ड केवल आपके ब्राउज़र के स्थानीय स्टोरेज में सुरक्षित रहते हैं।'
              : `All records stay exclusively on your device browser storage. Contact ${SUPPORT_EMAIL} for privacy questions.`}
          </p>
        </div>
      ),
    },
    {
      id: 'terms',
      iconSrc: APP_ICONS.proGstBills,
      ring: 'from-cyan-400 to-purple-500',
      title: isHi ? 'नियम व शर्तें (Terms & Conditions)' : 'Terms & Conditions',
      subtitle: isHi ? 'उपयोग दिशानिर्देश और लाइसेंस' : 'Usage License & Shopkeeper Guidelines',
      content: (
        <div className="space-y-1.5 text-[11px] text-zinc-300 leading-relaxed">
          <p>
            {isHi
              ? 'यह ऑफ़लाइन टूल सूट दुकानदारों और फ्रीलांसरों की सुविधा के लिए प्रदान किया गया है। आप अपनी डिवाइस पर उत्पन्न सभी इनवॉइस, कर दरों और बही-खाता प्रविष्टियों के सत्यापन के लिए स्वयं उत्तरदायी हैं।'
              : 'This offline-first studio is provided as a bookkeeping and invoice utility for merchants and freelancers. You retain full responsibility for verifying GST slabs, invoice numbers, and customer entries before filing returns.'}
          </p>
          <p className="text-zinc-400">
            {isHi
              ? 'ब्राउज़र डेटा साफ़ करने से पहले नियमित रूप से JSON बैकअप एक्सपोर्ट करने की सलाह दी जाती है।'
              : 'Regular JSON backup exports are recommended before clearing browser storage or switching devices.'}
          </p>
        </div>
      ),
    },
    {
      id: 'disclaimer',
      iconSrc: APP_ICONS.proUpiQr,
      ring: 'from-amber-400 to-orange-500',
      title: isHi ? 'अस्वीकरण (Disclaimer)' : 'Disclaimer',
      subtitle: isHi ? 'कर, चार्टर्ड एकाउंटेंट व UPI सत्यापन' : 'Tax Filing & UPI Settlement Notice',
      content: (
        <div className="space-y-1.5 text-[11px] text-zinc-300 leading-relaxed">
          <p>
            {isHi
              ? 'मासिक GST रिपोर्ट और चालान सारांश केवल आंतरिक व्यवसाय ट्रैकिंग के लिए हैं। आधिकारिक GSTR दाखिल करने से पहले अपने कर सलाहकार या CA से मिलान अवश्य करें।'
              : 'Monthly GST summaries and profit calculations are designed for daily shop bookkeeping. Please reconcile figures with your Chartered Accountant prior to official tax filings.'}
          </p>
          <p>
            {isHi
              ? 'UPI QR भुगतान सीधे आपकी दर्ज UPI ID और ग्राहक के भुगतान ऐप के बीच होते हैं; RR Tech Labs किसी भी फंड को होल्ड या प्रोसेस नहीं करता।'
              : 'UPI QR links route directly between your customer and your merchant UPI handle; RR Tech Labs never holds or processes payment funds.'}
          </p>
        </div>
      ),
    },
    {
      id: 'data-safety',
      iconSrc: APP_ICONS.setJson,
      ring: 'from-rose-500 to-amber-500',
      title: isHi ? 'डेटा सुरक्षा व स्थानीय रिकॉर्ड साफ़ करें' : 'Data Safety & Clear Local Records',
      subtitle: isHi ? 'बैकअप या फ़ोन डेटा रीसेट विकल्प' : 'Safely wipe local device storage',
      content: (
        <div className="space-y-2.5 text-[11px] text-zinc-300 leading-relaxed">
          <p>
            {isHi
              ? 'आप किसी भी समय अपने डिवाइस से सभी स्थानीय बिल, ग्राहक और खाता प्रविष्टियाँ हटा सकते हैं। कृपया पहले JSON बैकअप डाउनलोड कर लें।'
              : 'You can erase all bills, customer balances, inventory items, and shop preferences stored locally on this device. Export a JSON backup first if you need a copy.'}
          </p>
          <button
            type="button"
            onClick={() => setIsClearModalOpen(true)}
            className="w-full py-2 px-3 rounded-xl bg-rose-950/70 hover:bg-rose-900/70 text-rose-200 border border-rose-500/45 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <Trash2 width={16} height={16} className="w-4 h-4" />
            <span>{isHi ? 'सभी स्थानीय रिकॉर्ड साफ़ करें' : 'Clear All Local Records'}</span>
          </button>
        </div>
      ),
    },
    {
      id: 'about',
      iconSrc: APP_ICONS.appRrHub,
      ring: 'from-purple-500 to-cyan-400',
      title: isHi ? 'RR Tech Labs v3.0 के बारे में' : 'About RR Tech Labs v3.0',
      subtitle: isHi ? 'आधिकारिक वेबसाइट और चैनल्स' : 'Official Studio Portal & Channels',
      content: (
        <div className="space-y-2 text-[11px] text-zinc-300 leading-relaxed">
          <p>
            {isHi
              ? 'RR Tech Labs भारतीय व्यापारियों और उपयोगकर्ताओं के लिए तेज़, ऑफ़लाइन-प्रथम और गोपनीयता-केंद्रित 3D वेब व मोबाइल टूल्स का निर्माण करता है।'
              : 'RR Tech Labs builds ultra-fast, privacy-first offline utility apps with modern 3D interfaces for Indian shopkeepers, creators, and professionals.'}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={URL_RR_WEBSITE}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-semibold flex items-center gap-1 no-underline"
            >
              <span>rr-tech-labs.web.app</span>
              <ExternalLink width={16} height={16} className="w-3 h-3" />
            </a>
            <a
              href={URL_INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="px-2.5 py-1 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/35 text-pink-200 font-semibold no-underline"
            >
              Instagram ↗
            </a>
            <a
              href={URL_TELEGRAM}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 font-semibold no-underline"
            >
              Telegram ↗
            </a>
            <a
              href={URL_WHATSAPP_CHANNEL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-semibold no-underline"
            >
              WhatsApp Channel ↗
            </a>
          </div>
        </div>
      ),
    },
    {
      id: 'direct-support',
      iconSrc: APP_ICONS.mailSupport,
      ring: 'from-amber-400 to-yellow-500',
      title: isHi ? 'डायरेक्ट सपोर्ट व बग रिपोर्ट' : 'Direct Support & Bug Report',
      subtitle: SUPPORT_EMAIL,
      content: (
        <div className="space-y-2 text-[11px] text-zinc-300 leading-relaxed">
          <p>
            {isHi
              ? 'बग रिपोर्ट करने, GST सहायता पाने या फ़ीडबैक साझा करने के लिए तुरंत टिकट दर्ज करें या आधिकारिक ईमेल पर लिखें।'
              : 'Encountered an issue or need GST billing help? Open the instant in-app ticket form or reach our desk directly via email.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsTicketModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold text-xs transition"
            >
              {isHi ? 'इंस्टेंट टिकट दर्ज करें' : 'Open Ticket Desk'}
            </button>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=BillBook%20Support%20v3.0`}
              className="px-3 py-1.5 rounded-lg bg-cyan-600/80 hover:bg-cyan-500 text-white font-bold text-xs no-underline transition"
            >
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
      ),
    },
    {
      id: 'faqs',
      iconSrc: APP_ICONS.setLanguage,
      ring: 'from-sky-400 to-emerald-400',
      title: isHi ? 'अक्सर पूछे जाने वाले सवाल (4 FAQs)' : 'Frequently Asked Questions (4 FAQs)',
      subtitle: isHi ? 'ऑफ़लाइन सुरक्षा, UPI QR, व्हाट्सएप व बैकअप' : 'Offline Vault, UPI QR, WhatsApp & Backup',
      content: (
        <div className="divide-y divide-zinc-800/80">
          {faqs.map((faq, idx) => (
            <div key={idx} className="py-2 first:pt-0 last:pb-0">
              <p className="text-[11px] font-bold text-zinc-100">{faq.q}</p>
              <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-2.5 pb-[112px]">
      {/* 1. MULTI-COLOR HERO ENGINE BOX */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/35 p-3 shadow-2xl text-zinc-100 bg-[#08090f]/90 backdrop-blur-md">
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-blue-600/25 to-purple-600/25 border border-purple-400/40 text-[10px] font-bold text-cyan-300">
              <Sparkles width={16} height={16} className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isHi ? 'आरआर टेक लैब्स इंजन' : 'RR Tech Labs Engine'}</span>
            </div>
            <h2 className="text-[18px] sm:text-[20px] font-extrabold tracking-tight leading-snug text-rr-gradient">
              {isHi ? 'बिल व खाता प्रो इंजन • 100% ऑफ़लाइन' : 'Bill & Khata Pro Engine • 100% Offline Ready'}
            </h2>
            <p className="text-[11px] text-zinc-300 font-medium leading-relaxed">
              {isHi
                ? 'आपके डिवाइस पर चलने वाला निजी बिलिंग व बही-खाता स्टूडियो'
                : 'Private shop billing & ledger studio running locally on your device'}
            </p>
          </div>

          <div className="flex-shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold text-emerald-300 flex items-center gap-1 shadow-sm whitespace-nowrap">
              <ShieldCheck width={16} height={16} className="w-3.5 h-3.5 text-emerald-400" />
              {isHi ? 'ऑफ़लाइन वॉल्ट' : 'Offline Vault'}
            </span>
          </div>
        </div>

        {/* 2x2 Grid of 4 3D Feature Tiles */}
        <div className="relative z-10 grid grid-cols-2 gap-2 mt-3.5">
          <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2.5 hover:border-cyan-500/40 transition">
            <img
              src={APP_ICONS.proGstBills}
              alt="GST & Non-GST Bills"
              width={36}
              height={36}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <span className="text-[11px] font-semibold text-zinc-200 leading-tight">
              {isHi ? 'GST व नॉन-GST बिल' : 'GST & Non-GST Bills'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2.5 hover:border-purple-500/40 transition">
            <img
              src={APP_ICONS.proVoice}
              alt="Smart Voice Entry"
              width={36}
              height={36}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <span className="text-[11px] font-semibold text-zinc-200 leading-tight">
              {isHi ? 'स्मार्ट वॉयस एंट्री' : 'Smart Voice Entry'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2.5 hover:border-amber-500/40 transition">
            <img
              src={APP_ICONS.proUpiQr}
              alt="Exact UPI QR"
              width={36}
              height={36}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <span className="text-[11px] font-semibold text-zinc-200 leading-tight">
              {isHi ? 'सटीक UPI QR' : 'Exact UPI QR'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2.5 hover:border-emerald-500/40 transition">
            <img
              src={APP_ICONS.proKhata}
              alt="Offline Khata"
              width={36}
              height={36}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <span className="text-[11px] font-semibold text-zinc-200 leading-tight">
              {isHi ? 'ऑफ़लाइन खाता' : 'Offline Khata'}
            </span>
          </div>
        </div>

        {/* 1 Full-Width Bottom Tile: Instant Backup */}
        <div className="relative z-10 mt-2 p-2.5 rounded-xl bg-zinc-950/85 border border-zinc-800 flex items-center justify-between gap-2 hover:border-blue-500/40 transition">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={APP_ICONS.proBackup}
              alt="Instant Backup"
              width={38}
              height={38}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-white block truncate">
                {isHi ? 'तुरंत बैकअप' : 'Instant Backup'}
              </span>
              <span className="text-[9px] text-zinc-400 block truncate">
                {isHi ? '100% ऑन-डिवाइस JSON एक्सपोर्ट व रिस्टोर' : '100% On-device JSON export & restore'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportJSON}
            className="px-2.5 py-1.5 rounded-lg bg-blue-600/35 hover:bg-blue-600/55 border border-blue-400/35 text-[10px] font-bold text-blue-200 transition active:scale-95 flex items-center gap-1 flex-shrink-0"
          >
            <Download width={16} height={16} className="w-3.5 h-3.5" />
            {isHi ? 'एक्सपोर्ट' : 'Export'}
          </button>
        </div>
      </div>

      {/* 2. Shop Profile & UPI Setup */}
      <div className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Store width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <h3 className="text-[18px] font-extrabold leading-tight text-rr-gradient">
              {isHi ? 'दुकान प्रोफ़ाइल व UPI' : 'Shop Profile & UPI Setup'}
            </h3>
          </div>
          {savedSuccess && (
            <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold animate-fade-in">
              <Check width={16} height={16} className="w-3.5 h-3.5" />
              {isHi ? 'सेव हो गया!' : 'Saved!'}
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="mt-2.5 space-y-2">
          <div className="flex flex-col gap-2">
            <div>
              <label className="text-[10px] sm:text-[11px] text-zinc-400 block mb-1">
                {isHi ? 'दुकान / व्यापार का नाम' : 'Shop / Business Name'}
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Enter Shop Name"
                className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-zinc-700/80 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-[10px] sm:text-[11px] text-zinc-400 block mb-1">
                {isHi ? 'मालिक / प्रोप्राइटर का नाम' : 'Owner / Proprietor Name'}
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Enter Owner Name"
                className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-zinc-700/80 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-[10px] sm:text-[11px] text-zinc-400 block mb-1">
                {isHi ? 'मोबाइल नंबर' : 'Phone Number'}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit Phone"
                className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-zinc-700/80 text-xs text-white font-mono placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-[10px] sm:text-[11px] text-zinc-400 block mb-1">
                {isHi ? 'दुकान का पता' : 'Shop Address'}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter Shop Address"
                className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-zinc-700/80 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] sm:text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'दुकान GSTIN (वैकल्पिक)' : 'Shop GSTIN (Optional)'}
                </label>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="Enter GSTIN (Optional)"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-zinc-700/80 text-xs text-white font-mono uppercase placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[10px] sm:text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'कस्टम बिल प्रीफ़िक्स (वैकल्पिक)' : 'Custom Invoice Prefix (Optional)'}
                </label>
                <input
                  type="text"
                  value={invoicePrefix}
                  onChange={(e) => setInvoicePrefix(e.target.value)}
                  placeholder="INV-2026-"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-zinc-700/80 text-xs text-white font-mono placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] sm:text-[11px] text-cyan-300 font-semibold block mb-1 flex items-center justify-between">
                  <span>{isHi ? 'व्यापारी UPI ID (QR हेतु)' : 'Merchant UPI ID (For QR)'}</span>
                  <span className="text-[9px] text-zinc-500 font-normal">GPay / PhonePe / Paytm</span>
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-cyan-500/50 text-xs text-cyan-300 font-mono placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[10px] sm:text-[11px] text-rose-300 font-semibold block mb-1 flex items-center justify-between">
                  <span>
                    {isHi ? 'अतिदेय उधार अलर्ट सीमा (₹)' : 'Overdue Credit Threshold (₹)'}
                  </span>
                  <span className="text-[9px] text-zinc-500 font-normal">
                    {isHi ? 'डिफ़ॉल्ट ₹2,000' : 'Default ₹2,000'}
                  </span>
                </label>
                <input
                  type="number"
                  min={0}
                  step="100"
                  value={overdueCreditThreshold}
                  onChange={(e) => setOverdueCreditThreshold(e.target.value)}
                  placeholder="2000"
                  aria-label={isHi ? 'अतिदेय उधार अलर्ट सीमा' : 'Overdue credit threshold'}
                  className="w-full h-9 px-3 rounded-xl bg-zinc-950/80 border border-rose-500/40 text-xs text-rose-200 font-mono placeholder-zinc-500 focus:outline-none focus:border-rose-400"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] sm:text-[11px] text-zinc-400 block mb-1">
                {isHi ? 'बिल शर्तें व नियम (वैकल्पिक — हर बिल पर छपेगा)' : 'Invoice Terms & Conditions (Optional — Printed on Bills)'}
              </label>
              <textarea
                rows={2}
                value={termsAndConditions}
                onChange={(e) => setTermsAndConditions(e.target.value)}
                placeholder={
                  isHi
                    ? 'जैसे: 1. बिका हुआ माल वापस नहीं होगा। 2. भुगतान देय तिथि तक करें।'
                    : 'e.g. 1. Goods once sold will not be returned. 2. Subject to local jurisdiction.'
                }
                className="w-full p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-700/80 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              className="w-full sm:w-auto h-9 px-5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md shadow-cyan-600/30 transition active:scale-95 text-center"
            >
              {isHi ? 'प्रोफ़ाइल सुरक्षित करें' : 'Save Shop Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* 3. SETTINGS ACTION ROWS WITH 3D RASTER PNG ICONS */}
      <div className="space-y-2">
        {/* Row 1: Haptic Feedback */}
        <button
          type="button"
          onClick={onToggleHaptic}
          className="w-full py-2.5 px-3 rounded-xl glass-panel border border-zinc-800/90 hover:border-zinc-700 flex items-center justify-between transition text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <img
              src={APP_ICONS.setHaptic}
              alt="Haptic Feedback"
              width={38}
              height={38}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <div>
              <span className="text-xs font-semibold text-white block">
                {isHi ? 'हैप्टिक कंपन (Haptic Feedback)' : 'Haptic Feedback'}
              </span>
              <span className="text-[10px] text-zinc-400">
                {hapticEnabled ? (isHi ? 'सक्रिय (On)' : 'Enabled') : isHi ? 'बंद (Off)' : 'Disabled'}
              </span>
            </div>
          </div>
          <div
            className={`w-8 h-4 rounded-full transition-colors relative flex-shrink-0 ${
              hapticEnabled ? 'bg-amber-500' : 'bg-zinc-700'
            }`}
          >
            <div
              className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.25 transition-transform ${
                hapticEnabled ? 'left-4' : 'left-0.5'
              }`}
            />
          </div>
        </button>

        {/* Row 2: English / Hindi Smooth Sliding Switch */}
        <button
          type="button"
          onClick={onToggleLanguage}
          className="w-full py-2.5 px-3 rounded-xl glass-panel border border-zinc-800/90 hover:border-zinc-700 flex items-center justify-between transition text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <img
              src={APP_ICONS.setLanguage}
              alt="Language (English / हिंदी)"
              width={38}
              height={38}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <div>
              <span className="text-xs font-semibold text-white block">
                {isHi ? 'भाषा (Language Switch)' : 'Language (English / हिंदी)'}
              </span>
              <span className="text-[10px] text-cyan-400 font-bold">
                {isHi ? 'हिंदी (Hindi Active)' : 'English Active'}
              </span>
            </div>
          </div>
          <div className="flex items-center rounded-full bg-zinc-950/90 border border-zinc-700 p-0.5 text-[11px] font-bold shadow-inner relative min-w-[92px] flex-shrink-0">
            <div
              className={`absolute top-0.5 bottom-0.5 w-[44px] rounded-full bg-gradient-to-r from-cyan-600 to-blue-600 transition-transform duration-200 shadow-sm ${
                isHi ? 'translate-x-[44px]' : 'translate-x-0'
              }`}
            />
            <span className={`relative z-10 w-[44px] text-center py-0.5 rounded-full transition-colors ${!isHi ? 'text-white' : 'text-zinc-400'}`}>
              EN
            </span>
            <span className={`relative z-10 w-[44px] text-center py-0.5 rounded-full transition-colors ${isHi ? 'text-white' : 'text-zinc-400'}`}>
              हिंदी
            </span>
          </div>
        </button>

        {/* Row 3: 1-Tap PWA Install Button */}
        <div className="w-full py-2.5 px-3 rounded-xl glass-panel border border-zinc-800/90">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <img
                src={APP_ICONS.setPwa}
                alt="1-Tap PWA App Install"
                width={38}
                height={38}
                loading="eager"
                decoding="sync"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] flex-shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">
                  {isHi ? '1-टैप PWA इंस्टॉल' : '1-Tap PWA App Install'}
                </span>
                <span className="text-[10px] text-zinc-400">
                  {isInstalled
                    ? isHi
                      ? 'होम स्क्रीन पर स्थापित'
                      : 'Installed on device'
                    : isHi
                    ? 'होम स्क्रीन पर जोड़ें'
                    : 'Fast offline launcher'}
                </span>
              </div>
            </div>
            {isInstalled ? (
              <span className="text-[10px] px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30 flex-shrink-0">
                {isHi ? 'इंस्टॉल्ड' : 'Installed'}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (isInstallable && install) {
                    install();
                    setInstallTip(null);
                  } else if (isIOS) {
                    setShowIOSGuide(true);
                  } else {
                    setInstallTip(
                      isHi
                        ? 'ब्राउज़र मेनू (3 बिंदु) -> ऐप इंस्टॉल करें या होम स्क्रीन पर जोड़ें'
                        : 'Browser menu (3 dots) -> Install app / Add to Home screen'
                    );
                    setTimeout(() => setInstallTip(null), 5000);
                  }
                }}
                className="btn-3d-pill text-[11px] px-4 h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex-shrink-0"
              >
                {isHi ? 'इंस्टॉल' : 'Install'}
              </button>
            )}
          </div>
          {installTip && (
            <p className="mt-2 px-2.5 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-500/30 text-[10px] text-emerald-300 font-medium">
              {installTip}
            </p>
          )}
        </div>

        {/* Row 4: Share App Button */}
        <button
          type="button"
          onClick={handleShareApp}
          className="w-full py-2.5 px-3 rounded-xl glass-panel border border-zinc-800/90 hover:border-zinc-700 flex items-center justify-between transition text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <img
              src={APP_ICONS.setShare}
              alt="Share App"
              width={38}
              height={38}
              loading="eager"
              decoding="sync"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] flex-shrink-0"
            />
            <div>
              <span className="text-xs font-semibold text-white block">
                {isHi ? 'ऐप शेयर करें' : 'Share App'}
              </span>
              <span className="text-[10px] text-zinc-400">
                {isHi ? 'दुकानदार मित्रों के साथ साझा करें' : 'Share with shopkeeper friends'}
              </span>
            </div>
          </div>
          <span className="btn-3d-pill text-[11px] px-3.5 py-1.5 bg-blue-600 text-white font-bold border border-blue-400/40 flex-shrink-0">
            {shareCopied ? (isHi ? 'कॉपी हुआ' : 'Copied') : isHi ? 'शेयर' : 'Share'}
          </span>
        </button>

        {/* Row 5: JSON Backup & Restore Card */}
        <div className="w-full py-2.5 px-3 rounded-xl glass-panel border border-zinc-800/90 text-zinc-100">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={APP_ICONS.setJson}
                alt="JSON Backup & Restore"
                width={38}
                height={38}
                loading="eager"
                decoding="sync"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover bg-[#000000] flex-shrink-0"
              />
              <span className="text-xs font-bold text-white truncate">
                {isHi ? 'JSON बैकअप और रिस्टोर' : 'JSON Backup & Restore'}
              </span>
            </div>
            <span className="text-[10px] text-zinc-400 flex-shrink-0">
              {bills.length} {isHi ? 'बिल' : 'Bills'} • {customers.length} {isHi ? 'ग्राहक' : 'Customers'}
            </span>
          </div>

          <p className="mt-2 text-[11px] text-zinc-400 leading-relaxed">
            {isHi
              ? 'सारा डेटा केवल आपके फ़ोन पर 100% सुरक्षित रहता है। कभी भी स्थानीय बैकअप डाउनलोड करें।'
              : 'All records persist strictly on your device. Download a local backup to safeguard your data.'}
          </p>

          <div className="mt-2.5 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleExportJSON}
              className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/20 transition active:scale-95"
            >
              <Download width={16} height={16} className="w-3.5 h-3.5" />
              {isHi ? 'बैकअप डाउनलोड करें (Export JSON)' : 'Export JSON Backup'}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-1.5 border border-zinc-700 transition active:scale-95"
            >
              <Upload width={16} height={16} className="w-3.5 h-3.5" />
              {isHi ? 'बैकअप रिस्टोर करें (Import JSON)' : 'Restore from JSON'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJSON}
              className="hidden"
            />
            {backupFeedback && (
              <p className="text-[11px] text-cyan-300 text-center font-medium pt-1">
                {backupFeedback}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 4 & 5. OFFICIAL SOCIAL CHANNELS + ECOSYSTEM 5/5 LIVE APPS */}
      <EcosystemBoxes lang={lang} />

      {/* 6. STANDARDIZED "RR Tech Labs • 24/7 Support" CARD */}
      <section
        aria-label="RR Tech Labs 24/7 Support"
        className="glass-panel border border-amber-500/30 rounded-2xl p-3 sm:p-3.5 shadow-xl text-zinc-100"
      >
        <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={APP_ICONS.mailSupport}
              alt="RR Tech Labs 24/7 Support"
              width={40}
              height={40}
              loading="eager"
              decoding="sync"
              className="w-10 h-10 rounded-xl object-cover bg-[#000000] border border-amber-400/35 flex-shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-rr-gradient truncate">
                {isHi ? 'RR Tech Labs • 24/7 सहायता' : 'RR Tech Labs • 24/7 Support'}
              </h3>
              <p className="text-[10px] text-zinc-400 truncate">
                {isHi ? 'सहायता व शिकायत डेस्क' : 'Help & Complaint Desk'}
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 font-bold flex-shrink-0">
            {isHi ? 'सक्रिय' : 'Active'}
          </span>
        </div>

        <div className="mt-2.5 flex flex-col gap-2 p-3 rounded-xl bg-zinc-950/90 border border-zinc-800">
          <div>
            <span className="text-[10px] text-zinc-400 block uppercase">
              {isHi ? 'आधिकारिक सपोर्ट ईमेल' : 'Official Support Email'}
            </span>
            <span className="text-xs font-mono font-bold text-cyan-300 select-all">
              {SUPPORT_EMAIL}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="flex-1 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 border border-zinc-700 transition"
            >
              {copiedEmail ? (
                <Check width={16} height={16} className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy width={16} height={16} className="w-4 h-4" />
              )}
              <span>
                {copiedEmail ? (isHi ? 'कॉपी हुआ' : 'Copied') : isHi ? 'ईमेल कॉपी करें' : 'Copy Email'}
              </span>
            </button>

            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=RR%20BillBook%20Support`}
              className="flex-1 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/20 transition no-underline"
            >
              <Send width={16} height={16} className="w-4 h-4" />
              <span>{isHi ? 'ईमेल भेजें' : 'Send Email'}</span>
            </a>
          </div>
        </div>

        {/* Instant Ticket Desk Row */}
        <div className="mt-2 p-2.5 rounded-xl bg-zinc-950/90 border border-zinc-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-bold text-white block truncate">
              {isHi ? 'इंस्टेंट टिकट डेस्क' : 'Instant Ticket Desk'}
            </span>
            <span className="text-[10px] text-zinc-400 block truncate">
              {savedTicketsCount > 0
                ? isHi
                  ? `${savedTicketsCount} टिकट स्थानीय रूप से सहेजे गए`
                  : `${savedTicketsCount} ticket(s) logged on device`
                : isHi
                ? 'सीधे बग या बिलिंग सहायता रिपोर्ट करें'
                : 'Log a bug report or billing question directly'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTicketSavedBanner(null);
              setIsTicketModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold text-xs flex-shrink-0 transition active:scale-95"
          >
            {isHi ? 'समस्या रिपोर्ट करें' : 'Report Issue'}
          </button>
        </div>
      </section>

      {/* 7. UNIFIED LEGAL, TRUST & COMPANY DISCLOSURE HUB AT THE VERY BOTTOM */}
      <section
        aria-label="Legal, Trust & Company Disclosure Hub"
        className="glass-panel border border-zinc-800/90 rounded-2xl p-3 sm:p-3.5 shadow-xl text-zinc-100"
      >
        <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800 mb-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
              {isHi ? 'पारदर्शिता व अनुपालन' : 'Transparency & Compliance'}
            </span>
            <h3 className="text-sm font-extrabold text-rr-gradient truncate">
              {isHi
                ? 'लीगल, ट्रस्ट व कंपनी डिस्क्लोज़र हब'
                : 'Legal, Trust & Company Disclosure Hub'}
            </h3>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 font-semibold flex-shrink-0">
            v3.0
          </span>
        </div>

        <div className="space-y-2">
          {disclosureItems.map((item) => {
            const isOpen = openDisclosureId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#07080d]/90 border border-zinc-800/90 overflow-hidden transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenDisclosureId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="w-full p-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-zinc-900/60 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-[1.5px] rounded-xl bg-gradient-to-br ${item.ring} shadow-sm flex-shrink-0`}
                    >
                      <img
                        src={item.iconSrc}
                        alt={item.title}
                        width={36}
                        height={36}
                        loading="eager"
                        decoding="sync"
                        className="w-9 h-9 rounded-[10px] object-cover bg-[#000000] block"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-zinc-400 block truncate">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`faq-chevron text-zinc-400 mr-1 flex-shrink-0 ${
                      isOpen ? 'open' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 pt-2 border-t border-zinc-800/80 animate-fade-in">
                    {item.content}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* IN-APP DARK AMOLED SUPPORT TICKET MODAL (PORTALED TO document.body) */}
      {isTicketModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Instant Ticket Desk"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsTicketModalOpen(false);
              }
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              background: 'rgba(0, 0, 0, 0.78)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
            }}
          >
            <div
              className="rounded-2xl p-4 shadow-2xl text-zinc-100"
              style={{
                position: 'relative',
                zIndex: 10000,
                width: '100%',
                maxWidth: '420px',
                maxHeight: '85vh',
                overflowY: 'auto',
                background: '#090C14',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                opacity: 1,
                visibility: 'visible',
                pointerEvents: 'auto',
              }}
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-zinc-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={APP_ICONS.mailSupport}
                    alt="Instant Ticket Desk"
                    width={36}
                    height={36}
                    loading="eager"
                    decoding="sync"
                    className="w-9 h-9 rounded-xl object-cover bg-[#000000] flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-sm font-extrabold text-rr-gradient truncate">
                      {isHi ? 'इंस्टेंट टिकट डेस्क' : 'Instant Ticket Desk'}
                    </h4>
                    <p className="text-[10px] text-zinc-400 truncate">
                      {isHi
                        ? 'डिवाइस पर सुरक्षित • लॉगिन की आवश्यकता नहीं'
                        : 'Saved locally on device • Zero login required'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTicketModalOpen(false)}
                  aria-label="Close Ticket Modal"
                  className="w-8 h-8 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 flex items-center justify-center text-lg leading-none font-bold flex-shrink-0 transition"
                >
                  ×
                </button>
              </div>

              <form onSubmit={(e) => handleSubmitTicket(e, true)} className="mt-3 space-y-2.5">
                <div>
                  <label className="text-[10px] text-zinc-400 font-semibold block mb-1">
                    {isHi ? 'समस्या का प्रकार (Issue Type)' : 'Issue Type'}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['Bug Report', 'GST / Bill Help', 'Display / UI', 'General Help'] as const).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setTicketCategory(cat)}
                          className={`py-2 px-2.5 rounded-xl text-[11px] font-semibold border transition ${
                            ticketCategory === cat
                              ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ticket-subject-input"
                    className="text-[10px] text-zinc-400 font-semibold block mb-1"
                  >
                    {isHi ? 'विषय (Subject)' : 'Subject'}
                  </label>
                  <input
                    id="ticket-subject-input"
                    type="text"
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder={isHi ? 'संक्षिप्त शीर्षक लिखें...' : 'Brief issue title...'}
                    className="w-full h-9 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ticket-details-input"
                    className="text-[10px] text-zinc-400 font-semibold block mb-1"
                  >
                    {isHi ? 'विवरण (Details)' : 'Details'}
                  </label>
                  <textarea
                    id="ticket-details-input"
                    rows={3}
                    required
                    value={ticketDetails}
                    onChange={(e) => setTicketDetails(e.target.value)}
                    placeholder={
                      isHi ? 'समस्या या प्रश्न विस्तार से लिखें...' : 'Describe the bug or help needed...'
                    }
                    className="w-full p-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {ticketSavedBanner && (
                  <div className="p-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs font-semibold text-emerald-300 text-center">
                    {ticketSavedBanner}
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-400 via-purple-400 to-amber-400 hover:brightness-110 text-zinc-950 font-extrabold text-xs transition active:scale-[0.98]"
                  >
                    {isHi ? 'टिकट सेव व भेजें' : 'Save & Send Ticket'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* DARK AMOLED CONFIRMATION DIALOG FOR CLEARING LOCAL RECORDS */}
      {isClearModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Clear Local Records"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#07080d] border border-rose-500/45 p-4 shadow-2xl text-zinc-100">
            <div className="flex items-center gap-2 text-rose-400 mb-2">
              <AlertTriangle width={16} height={16} className="w-4 h-4 flex-shrink-0" />
              <h4 className="text-sm font-extrabold">
                {isHi ? 'स्थानीय रिकॉर्ड साफ़ करें?' : 'Clear All Local Records?'}
              </h4>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed mb-4">
              {isHi
                ? 'यह इस डिवाइस से सभी बिल, ग्राहक खाता प्रविष्टियाँ, खर्च और दुकान प्रोफ़ाइल स्थायी रूप से हटा देगा। इसे वापस नहीं लाया जा सकता।'
                : 'This permanently deletes all locally stored bills, customer khata transactions, catalog items, and shop details from this device. This cannot be undone.'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsClearModalOpen(false)}
                className="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs border border-zinc-700"
              >
                {isHi ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmClearLocalRecords}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
              >
                {isHi ? 'हाँ, साफ़ करें' : 'Yes, Clear All'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iOS Safari Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl glass-panel border border-zinc-700 p-5 text-zinc-100">
            <h4 className="text-sm font-bold text-white mb-2">
              {isHi ? 'iPhone / iPad पर इंस्टॉल करें' : 'Install on iPhone / iPad'}
            </h4>
            <p className="text-xs text-zinc-300 leading-relaxed mb-4">
              {isHi ? (
                <>
                  1. Safari में नीचे <strong>Share</strong> बटन पर टैप करें।<br />
                  2. नीचे स्क्रॉल करें और <strong>Add to Home Screen</strong> चुनें।<br />
                  3. ऊपर दाईं ओर <strong>Add</strong> पर टैप करें।
                </>
              ) : (
                <>
                  1. Tap the <strong>Share</strong> button (box with upward arrow) in Safari.<br />
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                  3. Tap <strong>Add</strong> in the top-right corner.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-xs"
            >
              {isHi ? 'बंद करें' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
