import React, { useState, useRef } from 'react';
import {
  Store,
  Download,
  Upload,
  Share2,
  Mail,
  Copy,
  Check,
  Shield,
  Vibrate,
  Globe,
  Smartphone,
  Send,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  Receipt,
  BookOpen,
  QrCode,
  HardDrive,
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
import { SUPPORT_EMAIL } from '../constants/ecosystem';
import { EcosystemBoxes } from './EcosystemBoxes';
import { DEFAULT_OVERDUE_CREDIT_THRESHOLD, resolveOverdueCreditThreshold } from '../utils/khata';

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

  // Email Copy State
  const [copiedEmail, setCopiedEmail] = useState(false);

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  // PWA Install Hook
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installTip, setInstallTip] = useState<string | null>(null);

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
      version: '2.5.0',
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
    navigator.clipboard.writeText(SUPPORT_EMAIL);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const [shareCopied, setShareCopied] = useState(false);

  const handleShareApp = () => {
    if (navigator.share) {
      navigator.share({
        title: 'BillBook: GST & Udhaar Khata • by RR Tech Labs',
        text: 'Compact, 100% offline billing & udhaar khata with 3D engine and exact UPI QR!',
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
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
        ? 'प्रत्येक बिल और ग्राहक खाते पर 1-टैप व्हाट्सएप बटन उपलब्ध है, जो स्वतः ही विनम्र हिंदी या इंग्लिश संदेश और आपकी UPI लिंक के साथ व्हाट्सएप चैट खोल देता है।'
        : 'Every bill and customer card has a 1-tap WhatsApp button that auto-formats a polite bilingual summary with your UPI pay link.',
    },
    {
      q: isHi ? 'फ़ोन बदलने पर डेटा कैसे ट्रांसफर करें?' : 'How to transfer data when changing phones?',
      a: isHi
        ? 'सेटिंग्स में "JSON बैकअप डाउनलोड" पर टैप करें। नई डिवाइस में इसी ऐप को खोलकर "बैकअप रिस्टोर" से उस फ़ाइल को अपलोड करें।'
        : 'Tap "Export JSON Backup" to save your records. On your new phone, open the app and tap "Restore from JSON" to import.',
    },
  ];

  return (
    <div className="space-y-2">
      {/* 1. MULTI-COLOR HERO ENGINE BOX */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/35 p-3 shadow-2xl text-zinc-100 bg-gradient-to-br from-blue-950/70 via-purple-950/60 to-cyan-950/70 backdrop-blur-md">
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-blue-600/30 to-purple-600/30 border border-purple-400/40 text-[10px] font-bold text-cyan-300">
              <Sparkles width={16} height={16} className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isHi ? 'आरआर टेक लैब्स इंजन' : 'RR Tech Labs Engine'}</span>
            </div>
            <h2 className="text-[18px] sm:text-[20px] font-extrabold text-white tracking-tight leading-snug">
              {isHi ? 'बिल व खाता प्रो इंजन • 100% ऑफ़लाइन' : 'Bill & Khata Pro Engine • 100% Offline Ready'}
            </h2>
            <p className="text-[11px] text-zinc-300 font-medium leading-relaxed">
              {isHi
                ? 'आपके डिवाइस पर चलने वाला निजी बिलिंग व बही-खाता स्टूडियो'
                : 'Private shop billing & ledger studio running locally on your device'}
            </p>
          </div>

          <div className="flex-shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300 flex items-center gap-1 shadow-sm whitespace-nowrap">
              <ShieldCheck width={16} height={16} className="w-3.5 h-3.5 text-emerald-400" />
              {isHi ? 'ऑफ़लाइन वॉल्ट' : 'Offline Vault'}
            </span>
          </div>
        </div>

        {/* 2x2 Grid of 4 Translucent Feature Tiles */}
        <div className="relative z-10 grid grid-cols-2 gap-2 mt-3.5">
          <div className="p-2.5 rounded-xl bg-zinc-950/50 border border-white/10 flex items-center gap-2 hover:border-cyan-500/40 transition">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center flex-shrink-0">
              <Receipt width={16} height={16} className="w-4 h-4 text-cyan-300" />
            </div>
            <span className="text-[11px] font-semibold text-zinc-200">
              {isHi ? 'GST व नॉन-GST बिल' : 'GST & Non-GST Bills'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-950/50 border border-white/10 flex items-center gap-2 hover:border-purple-500/40 transition">
            <div className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-400/30 flex items-center justify-center flex-shrink-0">
              <Sparkles width={16} height={16} className="w-4 h-4 text-purple-300" />
            </div>
            <span className="text-[11px] font-semibold text-zinc-200">
              {isHi ? 'स्मार्ट वॉयस एंट्री' : 'Smart Voice Entry'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-950/50 border border-white/10 flex items-center gap-2 hover:border-amber-500/40 transition">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center flex-shrink-0">
              <QrCode width={16} height={16} className="w-4 h-4 text-amber-300" />
            </div>
            <span className="text-[11px] font-semibold text-zinc-200">
              {isHi ? 'सटीक UPI QR' : 'Exact UPI QR'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-950/50 border border-white/10 flex items-center gap-2 hover:border-emerald-500/40 transition">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center flex-shrink-0">
              <BookOpen width={16} height={16} className="w-4 h-4 text-emerald-300" />
            </div>
            <span className="text-[11px] font-semibold text-zinc-200">
              {isHi ? 'ऑफ़लाइन खाता' : 'Offline Khata'}
            </span>
          </div>
        </div>

        {/* 1 Full-Width Bottom Tile */}
        <div className="relative z-10 mt-2 p-2.5 rounded-xl bg-zinc-950/60 border border-white/10 flex items-center justify-between hover:border-blue-500/40 transition">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center flex-shrink-0">
              <HardDrive width={16} height={16} className="w-4 h-4 text-blue-300" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-white block">
                {isHi ? 'तुरंत बैकअप' : 'Instant Backup'}
              </span>
              <span className="text-[9px] text-zinc-400">
                {isHi ? '100% ऑन-डिवाइस JSON एक्सपोर्ट व रिस्टोर' : '100% On-device JSON export & restore'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportJSON}
            className="px-2.5 py-1 rounded-lg bg-blue-600/40 hover:bg-blue-600/60 border border-blue-400/30 text-[10px] font-bold text-blue-200 transition active:scale-95 flex items-center gap-1"
          >
            <Download width={16} height={16} className="w-3.5 h-3.5" />
            {isHi ? 'एक्सपोर्ट' : 'Export'}
          </button>
        </div>
      </div>

      {/* 2. Shop Profile & UPI Setup (Clear of any hardcoded personal details) */}
      <div className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Store width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <h3 className="text-[18px] font-bold text-white leading-tight">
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

      {/* 3. SINGLE-COLUMN VERTICAL STACKED ACTION ROWS (Compact Mobile-App Proportions) */}
      <div className="space-y-2">
        {/* Row 1: Haptic Feedback */}
        <button
          onClick={onToggleHaptic}
          className="w-full py-2.5 px-3 rounded-xl glass-panel border border-zinc-800/90 hover:border-zinc-700 flex items-center justify-between transition text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <Vibrate width={16} height={16} className={`w-4 h-4 ${hapticEnabled ? 'text-amber-400' : 'text-zinc-500'}`} />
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
            className={`w-8 h-4 rounded-full transition-colors relative ${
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
          onClick={onToggleLanguage}
          className="w-full py-2.5 px-3.5 rounded-xl glass-panel border border-zinc-800/90 hover:border-zinc-700 flex items-center justify-between transition text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <Globe width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <div>
              <span className="text-xs font-semibold text-white block">
                {isHi ? 'भाषा (Language Switch)' : 'Language (English / हिंदी)'}
              </span>
              <span className="text-[10px] text-cyan-400 font-bold">
                {isHi ? 'हिंदी (Hindi Active)' : 'English Active'}
              </span>
            </div>
          </div>
          <div className="flex items-center rounded-full bg-zinc-950/90 border border-zinc-700 p-0.5 text-[11px] font-bold shadow-inner relative min-w-[92px]">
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
        <div className="w-full py-2.5 px-3.5 rounded-xl glass-panel border border-zinc-800/90">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Smartphone width={16} height={16} className="w-4 h-4 text-emerald-400" />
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
              <span className="text-[10px] px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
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
                className="btn-3d-pill text-[11px] px-4 h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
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
          onClick={handleShareApp}
          className="w-full py-2.5 px-3.5 rounded-xl glass-panel border border-zinc-800/90 hover:border-zinc-700 flex items-center justify-between transition text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <Share2 width={16} height={16} className="w-4 h-4 text-blue-400" />
            <div>
              <span className="text-xs font-semibold text-white block">
                {isHi ? 'ऐप शेयर करें' : 'Share App'}
              </span>
              <span className="text-[10px] text-zinc-400">
                {isHi ? 'दुकानदार मित्रों के साथ साझा करें' : 'Share with shopkeeper friends'}
              </span>
            </div>
          </div>
          <span className="btn-3d-pill text-[11px] px-3.5 py-1.5 bg-blue-600 text-white font-bold border border-blue-400/40">
            {shareCopied ? (isHi ? 'कॉपी हुआ' : 'Copied') : isHi ? 'शेयर' : 'Share'}
          </span>
        </button>

        {/* Row 5: JSON Backup & Restore Card (Single Column Stacked Actions) */}
        <div className="w-full py-2.5 px-3.5 rounded-xl glass-panel border border-zinc-800/90 text-zinc-100">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <Download width={16} height={16} className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-white">
                {isHi ? 'JSON बैकअप और रिस्टोर' : 'JSON Backup & Restore'}
              </span>
            </div>
            <span className="text-[10px] text-zinc-400">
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
              onClick={handleExportJSON}
              className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/20 transition active:scale-95"
            >
              <Download width={16} height={16} className="w-3.5 h-3.5" />
              {isHi ? 'बैकअप डाउनलोड करें (Export JSON)' : 'Export JSON Backup'}
            </button>

            <button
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
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-xs"
            >
              {isHi ? 'बंद करें' : 'Close'}
            </button>
          </div>
        </div>
      )}

      {/* 4 & 5. SEPARATE ECOSYSTEM BOXES (Official Social Channels + Our Ecosystem Live Apps) */}
      <EcosystemBoxes lang={lang} />

      {/* 6. Plain CSS 10px FAQ Chevrons Accordion */}
      <div className="glass-panel border border-zinc-800 rounded-2xl p-3 sm:p-3.5 shadow-xl text-zinc-100">
        <div className="flex items-center gap-2 pb-2.5 border-b border-zinc-800 mb-2">
          <HelpCircle width={16} height={16} className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs sm:text-sm font-bold text-white">
            {isHi ? 'अक्सर पूछे जाने वाले सवाल (FAQs)' : 'Frequently Asked Questions'}
          </h3>
        </div>

        <div className="divide-y divide-zinc-800/80">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={idx} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between text-left text-xs font-semibold text-zinc-200 hover:text-white transition"
                >
                  <span className="pr-2">{faq.q}</span>
                  <span className={`faq-chevron text-zinc-400 ${isOpen ? 'open' : ''}`} />
                </button>
                {isOpen && (
                  <p className="mt-2 text-[11px] text-zinc-400 leading-relaxed animate-fade-in">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. DEDICATED 24/7 CUSTOMER SUPPORT CARD */}
      <div className="glass-panel border border-zinc-800 rounded-2xl p-3 sm:p-3.5 shadow-xl text-zinc-100">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Mail width={16} height={16} className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              {isHi ? 'RR Tech Labs • 24/7 ग्राहक सहायता' : 'RR Tech Labs • 24/7 Customer Support'}
            </h3>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold flex-shrink-0">
            {isHi ? 'सक्रिय' : 'Active'}
          </span>
        </div>

        <div className="mt-2.5 flex flex-col gap-2 p-3 rounded-xl bg-zinc-950/80 border border-zinc-800">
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
              href={`mailto:${SUPPORT_EMAIL}?subject=RR%20Bill%20Khata%20Support`}
              className="flex-1 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/20 transition"
            >
              <Send width={16} height={16} className="w-4 h-4" />
              <span>{isHi ? 'ईमेल भेजें' : 'Send Email'}</span>
            </a>
          </div>
        </div>
      </div>

      {/* 8. 100% Local On-Device Privacy Policy Card */}
      <div className="glass-panel border border-emerald-500/30 rounded-2xl p-3 shadow-xl text-zinc-100">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
          <Shield width={16} height={16} className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs sm:text-sm font-bold text-white">
            {isHi ? '100% ऑन-डिवाइस प्राइवेसी पॉलिसी' : '100% Local On-Device Privacy Policy'}
          </h3>
        </div>
        <div className="mt-2 text-[11px] text-zinc-300 leading-relaxed space-y-1.5">
          <p>
            🔒 <strong>{isHi ? 'शून्य डेटा ट्रैकिंग:' : 'Zero Cloud Tracking:'}</strong>{' '}
            {isHi
              ? 'BillBook: GST & Udhaar Khata किसी भी सर्वर पर आपका व्यक्तिगत, वित्तीय या ग्राहक डेटा कभी नहीं भेजता।'
              : 'BillBook: GST & Udhaar Khata never transmits your customer transactions, bills, or shop details to any external server.'}
          </p>
          <p>
            🛡️ <strong>{isHi ? 'आपका डेटा, आपका नियंत्रण:' : 'Your Device, Your Control:'}</strong>{' '}
            {isHi
              ? 'सारा रिकॉर्ड केवल आपके ब्राउज़र के एन्क्रिप्टेड localStorage में रहता है।'
              : 'All records persist exclusively within your browser’s isolated localStorage. You own your data completely.'}
          </p>
        </div>
      </div>
    </div>
  );
};
