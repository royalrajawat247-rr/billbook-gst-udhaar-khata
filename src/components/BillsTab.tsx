import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  QrCode,
  Printer,
  Search,
  Package,
  AlertTriangle,
  TrendingUp,
  Wallet,
  Clock,
  Share2,
  Check,
  FileText,
} from 'lucide-react';
import {
  Bill,
  BillItem,
  CatalogItem,
  Customer,
  Language,
  PaymentStatus,
  ShopProfile,
  TaxType,
} from '../types';
import {
  calculateBillSummary,
  calculateItemAmount,
  copyBillSummaryToClipboard,
  formatINR,
  generateInvoiceNumber,
  getWhatsAppShareUrl,
} from '../utils/billing';
import { shareBillWithWhatsAppAndPdf } from '../utils/billPdf';
import { filterCatalogSuggestions } from '../utils/businessTools';
import { AnimatedCounter } from './AnimatedCounter';
import { PeekCatMascot } from './PeekCatMascot';

interface BillsTabProps {
  bills: Bill[];
  customers: Customer[];
  catalog: CatalogItem[];
  shop: ShopProfile;
  lang: Language;
  pendingSkuInsert: CatalogItem | null;
  onClearPendingSku: () => void;
  onAddCatalogItem: (item: Omit<CatalogItem, 'id'>) => void;
  onSaveBill: (bill: Bill, autoKhata: boolean) => void;
  onDeleteBill: (billId: string) => void;
  onOpenQR: (amount: number, invoiceNo: string) => void;
  onOpenPrint: (bill: Bill) => void;
}

export const BillsTab: React.FC<BillsTabProps> = ({
  bills,
  customers,
  catalog,
  shop,
  lang,
  pendingSkuInsert,
  onClearPendingSku,
  onAddCatalogItem,
  onSaveBill,
  onDeleteBill,
  onOpenQR,
  onOpenPrint,
}) => {
  const isHi = lang === 'hi';

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [taxType, setTaxType] = useState<TaxType>('NONE');
  const [taxRate, setTaxRate] = useState<number>(18);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Cash');
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [upiAmount, setUpiAmount] = useState<number>(0);
  const [partialPaid, setPartialPaid] = useState<number>(0);
  const [creditDueDate, setCreditDueDate] = useState<string>('');
  const [items, setItems] = useState<BillItem[]>([
    { id: '1', name: '', qty: 1, rate: 0, discountPercent: 0, amount: 0 },
  ]);

  // Search & Filter & Inline Form Error & Autocomplete Focus
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [formError, setFormError] = useState<string | null>(null);
  const [activeAutoIndex, setActiveAutoIndex] = useState<number | null>(null);

  // Insert SKU if triggered from ToolsTab Quick SKU Catalog
  useEffect(() => {
    if (!pendingSkuInsert) return;
    handleInsertCatalogItem(pendingSkuInsert);
    onClearPendingSku();
  }, [pendingSkuInsert]);

  const handleInsertCatalogItem = (sku: CatalogItem) => {
    setItems((prev) => {
      const emptyIdx = prev.findIndex((i) => !i.name.trim() && i.rate === 0);
      const newBillItem: BillItem = {
        id: 'sku_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        name: sku.name,
        qty: 1,
        rate: sku.rate,
        discountPercent: 0,
        amount: calculateItemAmount(1, sku.rate, 0),
      };
      if (emptyIdx !== -1) {
        const copy = [...prev];
        copy[emptyIdx] = newBillItem;
        return copy;
      }
      return [...prev, newBillItem];
    });
    if (sku.gstRate > 0 && taxType === 'NONE') {
      setTaxType('GST');
      setTaxRate(sku.gstRate);
    }
  };

  // Customer suggestions
  const filteredCustomerSuggestions = customerName.trim()
    ? customers
        .filter(
          (c) =>
            c.name.toLowerCase().includes(customerName.toLowerCase()) ||
            c.phone.includes(customerName)
        )
        .slice(0, 4)
    : [];

  const handleSelectCatalogSuggestion = (index: number, sku: CatalogItem) => {
    const updated = [...items];
    const current = updated[index];
    const qty = current?.qty > 0 ? current.qty : 1;
    const disc = current?.discountPercent || 0;
    updated[index] = {
      ...current,
      name: sku.name,
      unit: sku.unit,
      qty,
      rate: sku.rate,
      amount: calculateItemAmount(qty, sku.rate, disc),
    };
    setItems(updated);
    setActiveAutoIndex(null);
    if (sku.gstRate > 0) {
      if (taxType === 'NONE') setTaxType('GST');
      setTaxRate(sku.gstRate);
    }
  };

  const handleSaveItemToCatalog = (item: BillItem) => {
    const trimmed = item.name.trim();
    if (!trimmed) return;
    const alreadyExists = catalog.some(
      (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) return;
    onAddCatalogItem({
      name: trimmed,
      unit: item.unit || 'pcs',
      rate: Math.max(0, item.rate || 0),
      gstRate: taxType !== 'NONE' ? taxRate : 0,
      stockQty: 20,
      minThreshold: 5,
    });
  };

  const handleItemChange = (index: number, field: keyof BillItem, value: string | number) => {
    const updated = [...items];
    const item = { ...updated[index], [field]: value };
    item.amount = calculateItemAmount(item.qty, item.rate, item.discountPercent);
    updated[index] = item;
    setItems(updated);
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      { id: Date.now().toString(), name: '', qty: 1, rate: 0, discountPercent: 0, amount: 0 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const billSummary = calculateBillSummary(items, taxType, taxRate);

  const handleSubmitBill = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((item) => item.name.trim() && item.amount > 0);
    if (validItems.length === 0) {
      setFormError(
        isHi
          ? 'कृपया कम से कम एक आइटम का नाम और मूल्य दर्ज करें'
          : 'Please enter at least one item with a valid price'
      );
      return;
    }
    setFormError(null);

    const cleanPaidNow =
      paymentStatus === 'Credit'
        ? Math.min(billSummary.totalAmount, Math.max(0, partialPaid || 0))
        : undefined;

    const newBill: Bill = {
      id: 'b_' + Date.now(),
      invoiceNumber: generateInvoiceNumber(bills.length, shop.invoicePrefix),
      date: new Date().toISOString().split('T')[0],
      customerName: customerName.trim() || (isHi ? 'नकद ग्राहक' : 'Cash Customer'),
      customerPhone: customerPhone.trim(),
      items: validItems,
      subtotal: billSummary.subtotal,
      discountTotal: billSummary.discountTotal,
      taxType,
      taxRate: taxType === 'NONE' ? 0 : taxRate,
      cgst: billSummary.cgst,
      sgst: billSummary.sgst,
      igst: billSummary.igst,
      totalAmount: billSummary.totalAmount,
      paymentStatus,
      cashAmount: paymentStatus === 'Split' ? cashAmount : undefined,
      upiAmount: paymentStatus === 'Split' ? upiAmount : undefined,
      paidAmount: cleanPaidNow && cleanPaidNow > 0 ? cleanPaidNow : undefined,
      dueDate: paymentStatus === 'Credit' && creditDueDate ? creditDueDate : undefined,
      createdAt: Date.now(),
    };

    const isCredit = paymentStatus === 'Credit';
    onSaveBill(newBill, isCredit);

    // Reset Form
    setCustomerName('');
    setCustomerPhone('');
    setCashAmount(0);
    setUpiAmount(0);
    setPartialPaid(0);
    setCreditDueDate('');
    setItems([{ id: Date.now().toString(), name: '', qty: 1, rate: 0, discountPercent: 0, amount: 0 }]);
  };

  const [sharedBillId, setSharedBillId] = useState<string | null>(null);
  const [pdfSharedBillId, setPdfSharedBillId] = useState<string | null>(null);

  const handleShareWhatsApp = async (b: Bill) => {
    await copyBillSummaryToClipboard(b, shop, lang);
    setSharedBillId(b.id);
    setTimeout(() => setSharedBillId(null), 2000);
    const url = getWhatsAppShareUrl(b, shop, lang);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShareWhatsAppPdf = async (b: Bill) => {
    await copyBillSummaryToClipboard(b, shop, lang);
    const res = await shareBillWithWhatsAppAndPdf(b, shop, lang);
    if (res !== 'cancelled') {
      setPdfSharedBillId(b.id);
      setTimeout(() => setPdfSharedBillId(null), 2400);
    }
  };

  const handleSubmitAndShare = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const validItems = items.filter((i) => i.name.trim() && i.rate > 0);
    if (validItems.length === 0) {
      setFormError(
        isHi
          ? 'कम से कम एक वैध आइटम और दर भरें'
          : 'Please add at least one item with a valid rate'
      );
      return;
    }

    const cleanPaidNow = partialPaid > 0 ? Math.min(billSummary.totalAmount, partialPaid) : 0;
    const newBill: Bill = {
      id: 'bill_' + Date.now().toString(),
      invoiceNumber: generateInvoiceNumber(bills.length, shop.invoicePrefix),
      date: new Date().toISOString().split('T')[0],
      customerName: customerName.trim() || (isHi ? 'नकद ग्राहक' : 'Cash Customer'),
      customerPhone: customerPhone.trim(),
      items: validItems,
      subtotal: billSummary.subtotal,
      discountTotal: billSummary.discountTotal,
      taxType,
      taxRate: taxType === 'NONE' ? 0 : taxRate,
      cgst: billSummary.cgst,
      sgst: billSummary.sgst,
      igst: billSummary.igst,
      totalAmount: billSummary.totalAmount,
      paymentStatus,
      cashAmount: paymentStatus === 'Split' ? cashAmount : undefined,
      upiAmount: paymentStatus === 'Split' ? upiAmount : undefined,
      paidAmount: cleanPaidNow && cleanPaidNow > 0 ? cleanPaidNow : undefined,
      dueDate: paymentStatus === 'Credit' && creditDueDate ? creditDueDate : undefined,
      createdAt: Date.now(),
    };

    const isCredit = paymentStatus === 'Credit';
    onSaveBill(newBill, isCredit);

    // Launch WhatsApp directly
    const url = getWhatsAppShareUrl(newBill, shop, lang);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Reset Form
    setCustomerName('');
    setCustomerPhone('');
    setCashAmount(0);
    setUpiAmount(0);
    setPartialPaid(0);
    setCreditDueDate('');
    setItems([{ id: Date.now().toString(), name: '', qty: 1, rate: 0, discountPercent: 0, amount: 0 }]);
  };

  const filteredBills = bills.filter((b) => {
    const matchesSearch =
      b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.customerPhone.includes(searchQuery) ||
      b.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'ALL' || b.paymentStatus === filterStatus;
    return matchesSearch && matchesFilter;
  });

  // Dashboard Summary Metrics
  const totalBilledSales = bills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const totalCollectedSales = bills.reduce((sum, b) => {
    if (b.paymentStatus === 'Cash' || b.paymentStatus === 'UPI' || b.paymentStatus === 'Paid') {
      return sum + (b.totalAmount || 0);
    }
    if (b.paymentStatus === 'Split') {
      return sum + (b.cashAmount || 0) + (b.upiAmount || 0);
    }
    if (b.paymentStatus === 'Credit') {
      return sum + Math.min(b.totalAmount || 0, Math.max(0, b.paidAmount || 0));
    }
    return sum;
  }, 0);
  const totalCreditSales = bills.reduce((sum, b) => {
    if (b.paymentStatus !== 'Credit') return sum;
    const paidNow = Math.min(b.totalAmount || 0, Math.max(0, b.paidAmount || 0));
    return sum + Math.max(0, (b.totalAmount || 0) - paidNow);
  }, 0);
  const lowStockItems = catalog.filter((c) => c.stockQty <= c.minThreshold);

  const previewRemainingUdhaar = Math.max(
    0,
    billSummary.totalAmount - Math.min(billSummary.totalAmount, Math.max(0, partialPaid || 0))
  );

  return (
    <div className="space-y-2">
      {/* 3D PERSPECTIVE ANIMATED DASHBOARD SUMMARY CARDS */}
      <div className="grid grid-cols-3 gap-2 kpi-strip-3d">
        <div
          className="p-3 rounded-2xl glass-panel kpi-tile-3d border border-cyan-500/30 animate-card-enter"
          style={{ animationDelay: '0ms' }}
        >
          <div className="flex items-center gap-1 text-cyan-400 text-[10px] font-bold uppercase tracking-wider">
            <TrendingUp width={16} height={16} className="w-3.5 h-3.5" />
            <span>{isHi ? 'कुल बिक्री' : 'Total Sales'}</span>
          </div>
          <AnimatedCounter
            value={totalBilledSales}
            className="text-sm sm:text-base font-black text-cyan-300 font-mono block mt-1"
          />
          <span className="text-[9px] text-zinc-400 block mt-0.5">
            <AnimatedCounter value={bills.length} isCurrency={false} durationMs={420} />{' '}
            {isHi ? 'बिल' : 'Invoices'}
          </span>
        </div>

        <div
          className="p-3 rounded-2xl glass-panel kpi-tile-3d border border-emerald-500/30 animate-card-enter"
          style={{ animationDelay: '70ms' }}
        >
          <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
            <Wallet width={16} height={16} className="w-3.5 h-3.5" />
            <span>{isHi ? 'नकद / UPI' : 'Collected'}</span>
          </div>
          <AnimatedCounter
            value={totalCollectedSales}
            className="text-sm sm:text-base font-black text-emerald-400 font-mono block mt-1"
          />
          <span className="text-[9px] text-zinc-400 block mt-0.5">
            {isHi ? 'प्राप्त राशि' : 'Cash & UPI'}
          </span>
        </div>

        <div
          className="p-3 rounded-2xl glass-panel kpi-tile-3d border border-amber-500/30 animate-card-enter"
          style={{ animationDelay: '140ms' }}
        >
          <div className="flex items-center gap-1 text-amber-400 text-[10px] font-bold uppercase tracking-wider">
            <Clock width={16} height={16} className="w-3.5 h-3.5" />
            <span>{isHi ? 'उधार बिल' : 'Credit Bills'}</span>
          </div>
          <AnimatedCounter
            value={totalCreditSales}
            className="text-sm sm:text-base font-black text-amber-400 font-mono block mt-1"
          />
          <span className="text-[9px] text-zinc-400 block mt-0.5">
            {lowStockItems.length > 0 ? (
              <span className="text-rose-400 font-semibold">
                ⚠ <AnimatedCounter value={lowStockItems.length} isCurrency={false} durationMs={420} />{' '}
                {isHi ? 'कम स्टॉक' : 'Low Stock'}
              </span>
            ) : (
              isHi ? 'खाते में दर्ज' : 'In Khata'
            )}
          </span>
        </div>
      </div>

      {/* Low Stock Banner if any catalog items are below threshold */}
      {lowStockItems.length > 0 && (
        <div className="px-3 py-2 rounded-xl bg-rose-950/40 border border-rose-500/35 flex items-center justify-between text-xs animate-card-enter">
          <div className="flex items-center gap-2 text-rose-300">
            <AlertTriangle width={16} height={16} className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span className="text-[11px] font-medium">
              {isHi
                ? `${lowStockItems.length} आइटम का स्टॉक कम है:`
                : `${lowStockItems.length} Low-Stock Alert:`}{' '}
              <strong className="text-white">
                {lowStockItems
                  .slice(0, 3)
                  .map((i) => `${i.name} (${i.stockQty})`)
                  .join(', ')}
              </strong>
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
            Reorder
          </span>
        </div>
      )}

      {/* Fast Invoice Creator Card */}
      <div className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 animate-card-enter">
        <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-bold text-xs">
              🧾
            </div>
            <div>
              <h2 className="text-[18px] font-bold text-white leading-tight">
                {isHi ? 'त्वरित बिल / जीएसटी इनवॉइस' : 'Quick Bill & GST Invoice'}
              </h2>
              <p className="text-[10px] text-zinc-400">
                {shop.shopName
                  ? shop.shopName
                  : isHi
                  ? 'ऑफ़लाइन GST व नॉन-GST बिलिंग'
                  : 'Offline GST & Non-GST Billing'}
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-mono whitespace-nowrap flex-shrink-0">
            {generateInvoiceNumber(bills.length, shop.invoicePrefix)}
          </span>
        </div>

        <form onSubmit={handleSubmitBill} className="mt-2 space-y-2">
          {/* Customer Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 relative overflow-visible">
            <div>
              <label className="text-[11px] text-zinc-400 font-medium block mb-1">
                {isHi ? 'ग्राहक का नाम' : 'Customer Name'}
              </label>
              <div className="relative overflow-visible mt-3">
                <PeekCatMascot
                  idPrefix="cat-customer-name"
                  isFilled={customerName.trim().length > 0}
                  staggerDelaySec={0}
                />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={isHi ? 'नाम दर्ज करें' : 'Customer Name'}
                  className="relative z-10 w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700/80 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                />

                {/* Suggestions from Khata */}
                {filteredCustomerSuggestions.length > 0 && (
                  <div className="absolute top-full mt-1 left-0 right-0 sm:right-auto sm:w-64 z-30 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl p-1 text-xs">
                    <span className="text-[9px] text-zinc-500 px-2 py-0.5 block font-medium">
                      {isHi ? 'खाते से चुनें:' : 'Select from Khata:'}
                    </span>
                    {filteredCustomerSuggestions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCustomerName(c.name);
                          setCustomerPhone(c.phone);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
                      >
                        <span className="font-semibold">{c.name}</span>
                        <span className="text-[10px] text-zinc-400">{c.phone}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="text-[11px] text-zinc-400 font-medium block mb-1">
                {isHi ? 'मोबाइल नंबर (व्हाट्सएप हेतु)' : 'Mobile Phone'}
              </label>
              <div className="relative overflow-visible mt-3">
                <PeekCatMascot
                  idPrefix="cat-customer-phone"
                  isFilled={customerPhone.trim().length > 0}
                  staggerDelaySec={8}
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit Phone"
                  maxLength={10}
                  className="relative z-10 w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700/80 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Quick Saved SKU / Inventory Bar */}
          {catalog.length > 0 && (
            <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold text-cyan-300 flex items-center gap-1">
                  <Package width={16} height={16} className="w-3.5 h-3.5" />
                  {isHi ? 'स्टॉक / रेट लिस्ट से 1-टैप जोड़ें:' : 'Quick Add from Inventory / Rate List:'}
                </span>
                <span className="text-[9px] text-zinc-500">{catalog.length} SKUs</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {catalog.map((sku) => {
                  const isLow = sku.stockQty <= sku.minThreshold;
                  return (
                    <button
                      key={sku.id}
                      type="button"
                      onClick={() => handleInsertCatalogItem(sku)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border whitespace-nowrap flex items-center gap-1.5 transition active:scale-95 ${
                        isLow
                          ? 'bg-rose-950/40 border-rose-500/40 text-rose-200 hover:bg-rose-900/50'
                          : 'bg-zinc-900 border-zinc-700/80 text-zinc-200 hover:border-cyan-500/50'
                      }`}
                    >
                      <span>+ {sku.name}</span>
                      <span className="font-mono text-cyan-300">₹{sku.rate}</span>
                      <span
                        className={`text-[9px] px-1 rounded ${
                          isLow ? 'bg-rose-500/30 text-rose-300' : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {sku.stockQty} {sku.unit}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Item Rows Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] text-zinc-400 font-medium">
                {isHi ? 'सामान / आइटम्स' : 'Items & Quantities'}
              </label>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-[11px] px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 font-semibold flex items-center gap-1 border border-cyan-500/30 transition"
              >
                <Plus width={16} height={16} className="w-3.5 h-3.5" />
                {isHi ? 'आइटम जोड़ें' : 'Add Item'}
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, index) => {
                const matchedSku = item.name.trim()
                  ? catalog.find(
                      (c) => c.name.trim().toLowerCase() === item.name.trim().toLowerCase()
                    )
                  : undefined;
                const isLowStock = matchedSku ? matchedSku.stockQty <= matchedSku.minThreshold : false;
                const itemSuggestions =
                  activeAutoIndex === index && item.name.trim().length >= 1
                    ? filterCatalogSuggestions(catalog, item.name, 6)
                    : [];
                const canQuickSaveToCatalog = Boolean(item.name.trim() && !matchedSku);

                return (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 flex flex-col gap-2 relative"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 relative">
                      <div className="relative flex-1 min-w-[150px]">
                        <input
                          type="text"
                          value={item.name}
                          onFocus={() => setActiveAutoIndex(index)}
                          onBlur={() => setTimeout(() => setActiveAutoIndex((cur) => (cur === index ? null : cur)), 160)}
                          onChange={(e) => {
                            setActiveAutoIndex(index);
                            handleItemChange(index, 'name', e.target.value);
                          }}
                          placeholder={isHi ? `आइटम #${index + 1}` : `Item #${index + 1} Name`}
                          aria-label={`Item ${index + 1} name`}
                          className="w-full h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700/70 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                        />

                        {itemSuggestions.length > 0 && (
                          <div
                            className="absolute left-0 right-0 top-[38px] z-30 bg-zinc-900 border border-cyan-500/40 rounded-xl shadow-2xl p-1 text-xs max-h-48 overflow-y-auto"
                            role="listbox"
                            aria-label="Catalog suggestions"
                          >
                            {itemSuggestions.map((sku) => (
                              <button
                                key={sku.id}
                                type="button"
                                onMouseDown={(ev) => {
                                  ev.preventDefault();
                                  handleSelectCatalogSuggestion(index, sku);
                                }}
                                onClick={() => handleSelectCatalogSuggestion(index, sku)}
                                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 text-zinc-100 flex items-center justify-between gap-2"
                              >
                                <span className="font-semibold truncate">{sku.name}</span>
                                <span className="text-[10px] font-mono tabular-nums text-cyan-300 flex-shrink-0">
                                  ₹{sku.rate}/{sku.unit} • GST {sku.gstRate}%
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {item.unit && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 font-mono">
                          {item.unit}
                        </span>
                      )}

                      {matchedSku && (
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full font-bold border whitespace-nowrap tabular-nums ${
                            isLowStock
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {isLowStock ? '⚠ Low: ' : 'Stock: '}
                          {matchedSku.stockQty} {matchedSku.unit}
                        </span>
                      )}

                      {canQuickSaveToCatalog && (
                        <button
                          type="button"
                          onClick={() => handleSaveItemToCatalog(item)}
                          className="h-7 px-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/35 text-[10px] font-bold whitespace-nowrap transition active:scale-95"
                        >
                          {isHi ? '+ कैटलॉग में सेव' : '+ Save to Catalog'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 w-full">
                      <div className="w-16">
                        <span className="text-[9px] text-zinc-500 block uppercase">Qty</span>
                        <input
                          type="number"
                          min="1"
                          value={item.qty}
                          onChange={(e) =>
                            handleItemChange(index, 'qty', parseFloat(e.target.value) || 0)
                          }
                          className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700/70 text-xs text-white text-center font-mono tabular-nums focus:outline-none focus:border-cyan-400"
                        />
                      </div>

                      <div className="flex-1">
                        <span className="text-[9px] text-zinc-500 block uppercase">Rate (₹)</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.rate || ''}
                          onChange={(e) =>
                            handleItemChange(index, 'rate', parseFloat(e.target.value) || 0)
                          }
                          placeholder="0"
                          className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700/70 text-xs text-white text-right font-mono tabular-nums focus:outline-none focus:border-cyan-400"
                        />
                      </div>

                      <div className="w-16">
                        <span className="text-[9px] text-zinc-500 block uppercase">Disc %</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discountPercent || ''}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              'discountPercent',
                              parseFloat(e.target.value) || 0
                            )
                          }
                          placeholder="0"
                          className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700/70 text-xs text-white text-center font-mono tabular-nums focus:outline-none focus:border-cyan-400"
                        />
                      </div>

                      <div className="w-20 text-right">
                        <span className="text-[9px] text-zinc-500 block uppercase">Total</span>
                        <span className="text-xs font-bold text-cyan-300 font-mono tabular-nums block py-1">
                          ₹{item.amount.toFixed(2)}
                        </span>
                      </div>

                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          aria-label="Remove item"
                          className="p-1 mt-3 rounded-lg hover:bg-rose-950/60 text-zinc-500 hover:text-rose-400 transition"
                        >
                          <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tax Options & Payment Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
            {/* Tax Settings */}
            <div>
              <label className="text-[11px] text-zinc-400 font-medium block mb-1">
                {isHi ? 'टैक्स / जीएसटी प्रकार' : 'GST / Tax Mode'}
              </label>
              <div className="flex gap-1.5 mb-1.5">
                {(['NONE', 'GST', 'IGST'] as TaxType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTaxType(type)}
                    className={`flex-1 py-1 rounded-lg text-xs font-semibold border transition ${
                      taxType === type
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-700/60 hover:text-zinc-200'
                    }`}
                  >
                    {type === 'NONE'
                      ? isHi
                        ? 'बिना GST'
                        : 'Non-GST'
                      : type === 'GST'
                      ? 'CGST+SGST'
                      : 'IGST'}
                  </button>
                ))}
              </div>

              {taxType !== 'NONE' && (
                <div className="flex gap-1">
                  {[5, 12, 18, 28].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setTaxRate(rate)}
                      className={`flex-1 py-0.5 rounded text-[11px] font-mono font-medium border ${
                        taxRate === rate
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                      }`}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Payment Status */}
            <div>
              <label className="text-[11px] text-zinc-400 font-medium block mb-1">
                {isHi ? 'भुगतान स्थिति' : 'Payment Status'}
              </label>
              <div className="flex flex-wrap gap-1">
                {(['Cash', 'UPI', 'Split', 'Credit', 'Paid'] as PaymentStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setPaymentStatus(status)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                      paymentStatus === status
                        ? status === 'Credit'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-700/60'
                    }`}
                  >
                    {status === 'Credit'
                      ? isHi
                        ? 'उधार (Khata)'
                        : 'Credit / Udhaar'
                      : status}
                  </button>
                ))}
              </div>

              {paymentStatus === 'Split' && (
                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  <input
                    type="number"
                    min="0"
                    value={cashAmount || ''}
                    onChange={(e) => setCashAmount(parseFloat(e.target.value) || 0)}
                    placeholder="Cash ₹"
                    className="h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
                  />
                  <input
                    type="number"
                    min="0"
                    value={upiAmount || ''}
                    onChange={(e) => setUpiAmount(parseFloat(e.target.value) || 0)}
                    placeholder="UPI ₹"
                    className="h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
                  />
                </div>
              )}

              {paymentStatus === 'Credit' && (
                <div className="mt-2 p-2.5 rounded-xl bg-amber-950/25 border border-amber-500/30 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">
                        {isHi ? 'अभी जमा (₹) (वैकल्पिक)' : 'Paid Now (₹) (Optional)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={partialPaid || ''}
                        onChange={(e) => setPartialPaid(Math.max(0, parseFloat(e.target.value) || 0))}
                        placeholder="0"
                        aria-label="Paid Now Amount"
                        className="w-full h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">
                        {isHi ? 'देय तिथि (वैकल्पिक)' : 'Due Date (Optional)'}
                      </label>
                      <input
                        type="date"
                        value={creditDueDate}
                        onChange={(e) => setCreditDueDate(e.target.value)}
                        aria-label="Credit Due Date"
                        className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] text-white font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-amber-500/20">
                    <span className="text-amber-300 font-medium">
                      {isHi ? 'शेष बकाया (खाता में):' : 'Remaining Balance (Khata):'}
                    </span>
                    <span className="font-mono font-black text-amber-300">
                      {formatINR(previewRemainingUdhaar)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 font-medium"
            >
              {formError}
            </div>
          )}

          {/* Grand Total Summary Box */}
          <div className="p-3 rounded-xl bg-gradient-to-r from-zinc-900 to-zinc-950 border border-cyan-500/30 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase">
                {taxType !== 'NONE' ? `Taxable: ₹${billSummary.taxableAmount}` : 'Subtotal'}
              </span>
              <span className="text-xl font-black text-cyan-300">
                {formatINR(billSummary.totalAmount)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {shop.upiId && (
                <button
                  type="button"
                  onClick={() => onOpenQR(billSummary.totalAmount, 'PREVIEW')}
                  className="px-2.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-cyan-300 text-xs font-semibold flex items-center gap-1 border border-zinc-700 transition"
                  title="Show UPI QR"
                >
                  <QrCode width={16} height={16} className="w-4 h-4" />
                  <span className="hidden sm:inline">UPI QR</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSubmitAndShare}
                className="btn-3d-pill h-9 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5"
                title={isHi ? 'सेव करें व तुरंत व्हाट्सएप पर भेजें' : 'Save & One-Tap WhatsApp Share'}
              >
                <Share2 width={16} height={16} className="w-3.5 h-3.5" />
                <span>{isHi ? 'सेव व व्हाट्सएप' : 'Save & WhatsApp'}</span>
              </button>

              <button
                type="submit"
                className="btn-3d-pill h-9 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs"
              >
                {isHi ? 'बिल सेव करें' : 'Save Invoice'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Bill History & Invoices List */}
      <div className="glass-panel border border-zinc-800 rounded-2xl p-3 shadow-xl text-zinc-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-zinc-800">
          <div>
            <h3 className="text-[18px] font-bold text-white flex items-center gap-2 leading-tight">
              {isHi ? 'बिल रसीदें व इतिहास' : 'Invoices & Receipts'}
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                {bills.length}
              </span>
            </h3>
            <p className="text-[10px] text-zinc-400">
              {isHi ? 'कुल बिक्री:' : 'Total Sales:'}{' '}
              <strong className="text-emerald-400">{formatINR(totalBilledSales)}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-44">
              <Search width={16} height={16} className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isHi ? 'नाम या बिल नं...' : 'Name or bill no...'}
                className="w-full h-9 pl-8 pr-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            {/* Filter by Status */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              aria-label="Filter bills by status"
              className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-300 focus:outline-none"
            >
              <option value="ALL">{isHi ? 'सभी' : 'All'}</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Split">Split</option>
              <option value="Credit">Credit</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
        </div>

        {/* Bill Cards */}
        <div className="mt-2.5 space-y-2">
          {filteredBills.length === 0 ? (
            <div className="py-6 text-center text-zinc-500 text-xs">
              {isHi
                ? 'कोई बिल उपलब्ध नहीं है। ऊपर से नया बिल बनाएं!'
                : 'No bills yet. Create your first invoice above!'}
            </div>
          ) : (
            filteredBills.map((b) => {
              const paidNow = b.paymentStatus === 'Credit' ? Math.min(b.totalAmount, Math.max(0, b.paidAmount || 0)) : 0;
              const balDue = b.paymentStatus === 'Credit' ? Math.max(0, b.totalAmount - paidNow) : 0;
              return (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 hover:border-zinc-700 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-300">
                        {b.invoiceNumber}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-semibold border ${
                          b.paymentStatus === 'Credit'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        {b.paymentStatus}
                      </span>
                      <span className="text-[10px] text-zinc-500">{b.date}</span>
                      {b.dueDate && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-mono">
                          {isHi ? 'देय' : 'Due'} {b.dueDate}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-zinc-100 mt-0.5">
                      {b.customerName} {b.customerPhone ? `(${b.customerPhone})` : ''}
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      {b.items.map((i) => `${i.name} (${i.qty})`).join(', ')}
                    </div>
                    {b.paymentStatus === 'Credit' && (
                      <div className="text-[10px] text-amber-300 font-mono mt-0.5">
                        {paidNow > 0 ? `${isHi ? 'जमा' : 'Paid'}: ${formatINR(paidNow)} • ` : ''}
                        {isHi ? 'बकाया' : 'Bal'}: {formatINR(balDue)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <div className="text-right mr-1">
                      <span className="text-xs font-bold text-cyan-300 font-mono block">
                        {formatINR(b.totalAmount)}
                      </span>
                    </div>

                    {/* Exact UPI QR */}
                    {shop.upiId && (
                      <button
                        onClick={() => onOpenQR(b.totalAmount, b.invoiceNumber)}
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-cyan-400 transition"
                        title="UPI QR Code"
                        aria-label={`Show UPI QR for ${b.invoiceNumber}`}
                      >
                        <QrCode width={16} height={16} className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* One-Tap WhatsApp Formatted Text Share */}
                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(b)}
                      className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/35 transition active:scale-95 flex items-center justify-center"
                      title={isHi ? 'व्हाट्सएप टेक्स्ट सारांश भेजें' : 'Share Formatted Text on WhatsApp'}
                      aria-label={`Share ${b.invoiceNumber} text on WhatsApp`}
                    >
                      {sharedBillId === b.id ? (
                        <Check width={16} height={16} className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <Share2 width={16} height={16} className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {/* Direct WhatsApp + PDF Snippet Share */}
                    <button
                      type="button"
                      onClick={() => handleShareWhatsAppPdf(b)}
                      className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/35 transition active:scale-95 flex items-center gap-1 text-[10px] font-bold"
                      title={isHi ? 'व्हाट्सएप पर PDF व सारांश भेजें' : 'Share PDF Snippet & Summary via WhatsApp'}
                      aria-label={`Share ${b.invoiceNumber} PDF on WhatsApp`}
                    >
                      {pdfSharedBillId === b.id ? (
                        <Check width={16} height={16} className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <FileText width={16} height={16} className="w-3.5 h-3.5" />
                      )}
                      <span>PDF</span>
                    </button>

                    {/* Print & Share */}
                    <button
                      onClick={() => onOpenPrint(b)}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                      title="Print / Share Receipt"
                      aria-label={`Print or share ${b.invoiceNumber}`}
                    >
                      <Printer width={16} height={16} className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => onDeleteBill(b.id)}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-950/60 text-zinc-500 hover:text-rose-400 transition"
                      title="Delete Bill"
                      aria-label={`Delete ${b.invoiceNumber}`}
                    >
                      <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
