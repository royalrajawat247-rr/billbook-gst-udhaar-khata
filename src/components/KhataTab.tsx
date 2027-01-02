import React, { useState, useRef } from 'react';
import {
  Search,
  Phone,
  ArrowDownLeft,
  ArrowUpRight,
  MessageSquare,
  ChevronRight,
  UserPlus,
  Trash2,
  ArrowLeft,
  Calendar,
  Camera,
  X,
  Smartphone,
  Check,
  Tag,
  MapPin,
  Briefcase,
  Edit3,
} from 'lucide-react';
import { compressImageFileToDataUrl, getCustomerInitials, isValidPhotoDataUrl } from '../utils/photoUtils';
import {
  Bill,
  CashbookEntry,
  Customer,
  ExpenseEntry,
  KhataTransaction,
  KhataTransactionType,
  Language,
  ShopProfile,
  Supplier,
  SupplierTransaction,
  SupplierTransactionType,
} from '../types';
import {
  buildKhataReminderMessage,
  calculateKhataSummary,
  copyKhataSmsReminderToClipboard,
  CUSTOMER_BUSINESS_TYPES,
  evaluateCustomerCreditBadge,
  extractCustomerFilterOptions,
  filterKhataCustomers,
  getKhataSmsUrl,
  parseCustomerTags,
  PRESET_CUSTOMER_TAGS,
  resolveOverdueCreditThreshold,
} from '../utils/khata';
import { formatINR } from '../utils/billing';
import { AnimatedCounter } from './AnimatedCounter';
import { KhataModules } from './KhataModules';
import { ExpenseKharchaCard } from './ExpenseKharchaCard';

interface KhataTabProps {
  customers: Customer[];
  transactions: KhataTransaction[];
  suppliers: Supplier[];
  supplierTxs: SupplierTransaction[];
  cashbook: CashbookEntry[];
  bills: Bill[];
  expenses: ExpenseEntry[];
  shop: ShopProfile;
  lang: Language;
  onAddCustomer: (
    name: string,
    phone: string,
    address?: string,
    photoDataUrl?: string,
    meta?: { businessType?: string; location?: string; tags?: string[] }
  ) => string;
  onUpdateCustomerPhoto: (customerId: string, photoDataUrl?: string) => void;
  onUpdateCustomerDueDate: (customerId: string, dueDate: string) => void;
  onUpdateCustomerMeta: (
    customerId: string,
    meta: { businessType?: string; location?: string; tags?: string[] }
  ) => void;
  onAddTransaction: (
    customerId: string,
    type: KhataTransactionType,
    amount: number,
    description: string,
    date?: string
  ) => void;
  onDeleteCustomer: (customerId: string) => void;
  onDeleteTransaction: (txId: string) => void;
  onAddSupplier: (name: string, phone: string, category?: string) => void;
  onAddSupplierTx: (
    supplierId: string,
    type: SupplierTransactionType,
    amount: number,
    description: string
  ) => void;
  onDeleteSupplier: (supplierId: string) => void;
  onAddCashbookEntry: (entry: Omit<CashbookEntry, 'id' | 'createdAt'>) => void;
  onDeleteCashbookEntry: (entryId: string) => void;
  onAddExpense: (entry: Omit<ExpenseEntry, 'id' | 'createdAt'>) => void;
  onDeleteExpense: (id: string) => void;
  onBackupExported?: () => void;
}

export const KhataTab: React.FC<KhataTabProps> = ({
  customers,
  transactions,
  suppliers,
  supplierTxs,
  cashbook,
  bills,
  expenses,
  shop,
  lang,
  onAddCustomer,
  onUpdateCustomerPhoto,
  onUpdateCustomerDueDate,
  onUpdateCustomerMeta,
  onAddTransaction,
  onDeleteCustomer,
  onDeleteTransaction,
  onAddSupplier,
  onAddSupplierTx,
  onDeleteSupplier,
  onAddCashbookEntry,
  onDeleteCashbookEntry,
  onAddExpense,
  onDeleteExpense,
  onBackupExported,
}) => {
  const isHi = lang === 'hi';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'RECEIVABLE' | 'OVERDUE' | 'PAYABLE' | 'SETTLED'>('ALL');
  const [businessTypeFilter, setBusinessTypeFilter] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add Customer Modal
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustBusinessType, setNewCustBusinessType] = useState('');
  const [newCustLocation, setNewCustLocation] = useState('');
  const [newCustTagsRaw, setNewCustTagsRaw] = useState('');
  const [newCustPhoto, setNewCustPhoto] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const addPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const detailPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Edit Existing Customer Category / Tags State
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [editBusinessType, setEditBusinessType] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editTagsRaw, setEditTagsRaw] = useState('');

  // Add Transaction Modal
  const [txType, setTxType] = useState<KhataTransactionType>('YOU_GAVE');
  const [showAddTx, setShowAddTx] = useState(false);
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);

  const summary = calculateKhataSummary(customers);
  const filterOptions = extractCustomerFilterOptions(customers);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;
  const customerTransactions = selectedCustomerId
    ? transactions
        .filter((t) => t.customerId === selectedCustomerId)
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];

  const overdueThreshold = resolveOverdueCreditThreshold(shop.overdueCreditThreshold);
  const todayStr = new Date().toISOString().split('T')[0];
  const overdueAlertCount = customers.filter(
    (c) => evaluateCustomerCreditBadge(c, overdueThreshold, todayStr).shouldPulse
  ).length;
  const overdueDateCount = customers.filter(
    (c) => evaluateCustomerCreditBadge(c, overdueThreshold, todayStr).isOverdueDate
  ).length;

  const filteredCustomers = filterKhataCustomers(customers, {
    searchQuery,
    balanceFilter: filterType,
    businessTypeFilter,
    locationFilter,
    tagFilter,
    todayDate: todayStr,
  });

  const handleSelectPhotoForNewCustomer = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhotoError(null);
      const dataUrl = await compressImageFileToDataUrl(file, 160, 0.78);
      setNewCustPhoto(dataUrl);
    } catch {
      setPhotoError(isHi ? 'फ़ोटो प्रोसेस नहीं हो सका' : 'Could not process image file');
    }
    e.target.value = '';
  };

  const handleUpdateDetailPhoto = async (
    customerId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhotoError(null);
      const dataUrl = await compressImageFileToDataUrl(file, 160, 0.78);
      onUpdateCustomerPhoto(customerId, dataUrl);
    } catch {
      setPhotoError(isHi ? 'फ़ोटो अपडेट नहीं हो सका' : 'Could not update photo');
    }
    e.target.value = '';
  };

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    const parsedTags = parseCustomerTags(newCustTagsRaw);
    const newId = onAddCustomer(
      newCustName.trim(),
      newCustPhone.trim(),
      newCustAddress.trim(),
      newCustPhoto,
      {
        businessType: newCustBusinessType.trim() || undefined,
        location: newCustLocation.trim() || undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
      }
    );
    setNewCustName('');
    setNewCustPhone('');
    setNewCustAddress('');
    setNewCustBusinessType('');
    setNewCustLocation('');
    setNewCustTagsRaw('');
    setNewCustPhoto(undefined);
    setPhotoError(null);
    setShowAddCustomer(false);
    setSelectedCustomerId(newId);
  };

  const handleToggleNewTagPreset = (tag: string) => {
    const current = parseCustomerTags(newCustTagsRaw);
    const exists = current.some((t) => t.toLowerCase() === tag.toLowerCase());
    const next = exists
      ? current.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...current, tag];
    setNewCustTagsRaw(next.join(', '));
  };

  const startEditingMeta = (cust: Customer) => {
    setEditBusinessType(cust.businessType || '');
    setEditLocation(cust.location || '');
    setEditTagsRaw((cust.tags || []).join(', '));
    setIsEditingMeta(true);
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const parsedTags = parseCustomerTags(editTagsRaw);
    onUpdateCustomerMeta(selectedCustomer.id, {
      businessType: editBusinessType.trim() || undefined,
      location: editLocation.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
    });
    setIsEditingMeta(false);
  };

  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(txAmount);
    if (!selectedCustomerId || !amt || amt <= 0) return;

    onAddTransaction(selectedCustomerId, txType, amt, txDesc.trim(), txDate);
    setTxAmount('');
    setTxDesc('');
    setShowAddTx(false);
  };

  const handleSendReminder = (customer: Customer) => {
    const message = buildKhataReminderMessage(customer.name, customer.runningBalance, shop, lang);
    const cleanPhone = (customer.phone || '').replace(/\D/g, '');
    const phoneParam = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const url = phoneParam
      ? `https://api.whatsapp.com/send?phone=${phoneParam}&text=${encodeURIComponent(message)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const [smsSentId, setSmsSentId] = useState<string | null>(null);

  const handleSmsCopyFeedback = (customer: Customer) => {
    void copyKhataSmsReminderToClipboard(customer.name, customer.runningBalance, shop, lang);
    setSmsSentId(customer.id);
    setTimeout(() => setSmsSentId(null), 2000);
  };

  return (
    <div className="space-y-2">
      {/* KHATA SUMMARY DASHBOARD WITH ENTRY ANIMATION & ANIMATED COUNTERS */}
      <div className="grid grid-cols-2 gap-2">
        <div
          className="p-3 rounded-2xl glass-panel border border-emerald-500/30 shadow-lg animate-card-enter"
          style={{ animationDelay: '0ms' }}
        >
          <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-semibold uppercase tracking-wider mb-0.5">
            <ArrowDownLeft width={16} height={16} className="w-3.5 h-3.5" />
            <span>{isHi ? 'कुल लेना है (Udhaar)' : "You'll Get"}</span>
          </div>
          <AnimatedCounter
            value={summary.totalReceivable}
            className="text-xl sm:text-2xl font-black text-emerald-400 font-mono block"
          />
          <p className="text-[10px] text-zinc-400 mt-1">
            <AnimatedCounter value={summary.customersWithUdhaar} isCurrency={false} durationMs={420} />{' '}
            {isHi ? 'ग्राहकों पर बकाया' : 'customers owe you'}
          </p>
        </div>

        <div
          className="p-3 rounded-2xl glass-panel border border-amber-500/30 shadow-lg animate-card-enter"
          style={{ animationDelay: '80ms' }}
        >
          <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-semibold uppercase tracking-wider mb-0.5">
            <ArrowUpRight width={16} height={16} className="w-3.5 h-3.5" />
            <span>{isHi ? 'कुल देना है (Advance)' : "You'll Give"}</span>
          </div>
          <AnimatedCounter
            value={summary.totalPayable}
            className="text-xl sm:text-2xl font-black text-amber-400 font-mono block"
          />
          <p className="text-[10px] text-zinc-400 mt-1">
            {isHi ? 'ग्राहकों का अग्रिम जमा' : 'Customer advances'}
          </p>
        </div>
      </div>

      {/* CUSTOMER LEDGER VIEW (When a customer is selected) */}
      {selectedCustomer ? (
        <div className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-2xl animate-fade-in text-zinc-100">
          {/* Customer Header */}
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
            <button
              onClick={() => {
                setConfirmDeleteId(null);
                setIsEditingMeta(false);
                setSelectedCustomerId(null);
              }}
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
            >
              <ArrowLeft width={16} height={16} className="w-4 h-4" />
              <span>{isHi ? 'सभी ग्राहक' : 'All Customers'}</span>
            </button>

            {confirmDeleteId === selectedCustomer.id ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomer(selectedCustomer.id);
                    setConfirmDeleteId(null);
                    setSelectedCustomerId(null);
                  }}
                  className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold"
                >
                  {isHi ? 'पुष्टि करें' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-2 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-[10px]"
                >
                  {isHi ? 'रद्द' : 'Cancel'}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteId(selectedCustomer.id)}
                className="text-zinc-500 hover:text-rose-400 p-1 transition"
                title="Delete Customer"
                aria-label={`Delete ${selectedCustomer.name}`}
              >
                <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              {/* Customer Profile Avatar + Capture / Replace */}
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <div className="relative w-14 h-14 rounded-full overflow-hidden bg-gradient-to-br from-zinc-800 to-zinc-900 border-2 border-cyan-500/40 flex items-center justify-center shadow-lg">
                  {isValidPhotoDataUrl(selectedCustomer.photoDataUrl) ? (
                    <img
                      src={selectedCustomer.photoDataUrl}
                      alt={selectedCustomer.name}
                      loading="eager"
                      decoding="sync"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-black text-base text-amber-300">
                      {getCustomerInitials(selectedCustomer.name)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => detailPhotoInputRef.current?.click()}
                    className="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-cyan-300 font-semibold border border-zinc-700 flex items-center gap-1"
                    aria-label={isHi ? 'ग्राहक फ़ोटो बदलें' : 'Change customer photo'}
                  >
                    <Camera width={16} height={16} className="w-3 h-3" />
                    <span>{isHi ? 'फ़ोटो' : 'Photo'}</span>
                  </button>
                  {isValidPhotoDataUrl(selectedCustomer.photoDataUrl) && (
                    <button
                      type="button"
                      onClick={() => onUpdateCustomerPhoto(selectedCustomer.id, undefined)}
                      className="p-0.5 rounded-md bg-zinc-800 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-300 border border-zinc-700"
                      aria-label={isHi ? 'फ़ोटो हटाएं' : 'Remove photo'}
                      title={isHi ? 'फ़ोटो हटाएं' : 'Remove photo'}
                    >
                      <X width={16} height={16} className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <input
                  ref={detailPhotoInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={(e) => handleUpdateDetailPhoto(selectedCustomer.id, e)}
                  className="hidden"
                  aria-label={isHi ? 'ग्राहक फ़ोटो अपलोड या कैप्चर करें' : 'Upload or capture customer photo'}
                />
              </div>

              <div>
                <h2 className="text-[18px] font-black text-white leading-tight">
                  {selectedCustomer.name}
                </h2>
                {selectedCustomer.phone && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-mono text-zinc-400">{selectedCustomer.phone}</span>
                    <a
                      href={`tel:${selectedCustomer.phone}`}
                      className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-cyan-400 text-xs"
                      title="Call"
                    >
                      <Phone width={16} height={16} className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <Calendar width={16} height={16} className="w-3.5 h-3.5 text-purple-400" />
                  <input
                    type="date"
                    value={selectedCustomer.dueDate || ''}
                    onChange={(e) => onUpdateCustomerDueDate(selectedCustomer.id, e.target.value)}
                    aria-label="Set customer due date"
                    className="h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] text-zinc-200 font-mono"
                  />
                </div>

                {/* Business Type, Location & Tags Metadata + Edit */}
                <div className="mt-2 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                    {selectedCustomer.businessType && (
                      <span className="inline-flex items-center gap-1 text-cyan-300 font-medium">
                        <Briefcase width={16} height={16} className="w-3 h-3" />
                        {selectedCustomer.businessType}
                      </span>
                    )}
                    {selectedCustomer.businessType && selectedCustomer.location && (
                      <span aria-hidden="true">·</span>
                    )}
                    {selectedCustomer.location && (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                        <MapPin width={16} height={16} className="w-3 h-3" />
                        {selectedCustomer.location}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        isEditingMeta ? setIsEditingMeta(false) : startEditingMeta(selectedCustomer)
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200 border border-zinc-700"
                    >
                      <Edit3 width={16} height={16} className="w-3 h-3" />
                      {isEditingMeta
                        ? isHi
                          ? 'बंद'
                          : 'Close'
                        : isHi
                        ? 'श्रेणी / टैग'
                        : 'Category / Tags'}
                    </button>
                  </div>

                  {selectedCustomer.tags && selectedCustomer.tags.length > 0 && (
                    <div className="text-[10px] text-purple-300 flex items-center gap-1.5 flex-wrap">
                      <Tag width={16} height={16} className="w-3 h-3 text-purple-400" />
                      <span>{selectedCustomer.tags.join(' · ')}</span>
                    </div>
                  )}

                  {isEditingMeta && (
                    <form
                      onSubmit={handleSaveMeta}
                      className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-700 space-y-2 mt-1"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <select
                          value={editBusinessType}
                          onChange={(e) => setEditBusinessType(e.target.value)}
                          aria-label={isHi ? 'व्यापार प्रकार' : 'Business Type'}
                          className="h-9 px-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white"
                        >
                          <option value="">
                            {isHi ? '-- व्यापार प्रकार चुनें --' : '-- Business Type --'}
                          </option>
                          {CUSTOMER_BUSINESS_TYPES.map((bt) => (
                            <option key={bt} value={bt}>
                              {bt}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          placeholder={isHi ? 'स्थान / क्षेत्र' : 'Location / Market'}
                          className="h-9 px-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={editTagsRaw}
                        onChange={(e) => setEditTagsRaw(e.target.value)}
                        placeholder={isHi ? 'टैग (कॉमा से लिखें: VIP, Monthly)' : 'Tags (comma-separated: VIP, Monthly)'}
                        className="w-full h-9 px-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setIsEditingMeta(false)}
                          className="px-2.5 py-1 rounded bg-zinc-800 text-zinc-300 text-[11px]"
                        >
                          {isHi ? 'रद्द' : 'Cancel'}
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px]"
                        >
                          {isHi ? 'सेव' : 'Save'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>

            {/* Running Balance Banner */}
            {(() => {
              const detailBadge = evaluateCustomerCreditBadge(
                selectedCustomer,
                overdueThreshold,
                todayStr
              );
              return (
                <div
                  data-credit-badge={
                    detailBadge.shouldPulse
                      ? 'overdue-pulse'
                      : selectedCustomer.runningBalance > 0
                      ? 'receivable'
                      : selectedCustomer.runningBalance < 0
                      ? 'payable'
                      : 'settled'
                  }
                  className={`text-left sm:text-right p-3 rounded-xl border transition-colors ${
                    detailBadge.shouldPulse
                      ? 'bg-rose-950/35 border-rose-500/55 credit-badge-overdue-pulse'
                      : 'bg-zinc-900/90 border-zinc-800'
                  }`}
                >
                  <div className="flex items-center sm:justify-end gap-1.5 mb-0.5">
                    <span className="text-[10px] text-zinc-400 uppercase">
                      {selectedCustomer.runningBalance > 0
                        ? isHi
                          ? 'लेना बाकी (You will get)'
                          : 'Pending Due (You will get)'
                        : selectedCustomer.runningBalance < 0
                        ? isHi
                          ? 'देना बाकी (You will give)'
                          : 'Advance (You will give)'
                        : isHi
                        ? 'खाता बराबर (Settled)'
                        : 'Settled'}
                    </span>
                    {detailBadge.shouldPulse && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-[9px] font-bold text-rose-200 uppercase tracking-wide">
                        {detailBadge.isOverdueDate
                          ? isHi
                            ? `अतिदेय > ${formatINR(detailBadge.threshold)}`
                            : `Overdue > ${formatINR(detailBadge.threshold)}`
                          : isHi
                          ? `सीमा पार > ${formatINR(detailBadge.threshold)}`
                          : `Over Limit > ${formatINR(detailBadge.threshold)}`}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xl font-black font-mono tabular-nums ${
                      detailBadge.shouldPulse
                        ? 'text-rose-300'
                        : selectedCustomer.runningBalance > 0
                        ? 'text-emerald-400'
                        : selectedCustomer.runningBalance < 0
                        ? 'text-amber-400'
                        : 'text-zinc-400'
                    }`}
                  >
                    {formatINR(Math.abs(selectedCustomer.runningBalance))}
                  </span>
                </div>
              );
            })()}
          </div>

          {/* Quick Reminder & Action Buttons */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => handleSendReminder(selectedCustomer)}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition active:scale-95 whitespace-nowrap"
            >
              <MessageSquare width={16} height={16} className="w-3.5 h-3.5" />
              <span>{isHi ? 'व्हाट्सएप तगादा' : 'WhatsApp Reminder'}</span>
            </button>

            <a
              href={getKhataSmsUrl(
                selectedCustomer.phone,
                selectedCustomer.name,
                selectedCustomer.runningBalance,
                shop,
                lang
              )}
              onClick={() => handleSmsCopyFeedback(selectedCustomer)}
              className="flex-1 py-2 px-3 rounded-xl bg-cyan-600/90 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/20 transition active:scale-95 whitespace-nowrap"
              title={isHi ? 'SMS तगादा / रिमाइंडर भेजें' : 'Send 1-Tap SMS Reminder'}
              aria-label={`SMS reminder for ${selectedCustomer.name}`}
            >
              {smsSentId === selectedCustomer.id ? (
                <Check width={16} height={16} className="w-3.5 h-3.5 text-cyan-200" />
              ) : (
                <Smartphone width={16} height={16} className="w-3.5 h-3.5" />
              )}
              <span>{isHi ? 'SMS तगादा' : 'SMS Reminder'}</span>
            </a>
          </div>

          {/* You Gave / You Got Buttons */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setTxType('YOU_GAVE');
                setShowAddTx(true);
              }}
              className="py-3 px-3 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/20 transition active:scale-95"
            >
              <ArrowUpRight width={16} height={16} className="w-4 h-4" />
              {isHi ? 'उधार दिया (You Gave)' : 'You Gave (Debit)'}
            </button>

            <button
              onClick={() => {
                setTxType('YOU_GOT');
                setShowAddTx(true);
              }}
              className="py-3 px-3 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 transition active:scale-95"
            >
              <ArrowDownLeft width={16} height={16} className="w-4 h-4" />
              {isHi ? 'जमा मिला (You Got)' : 'You Got (Credit)'}
            </button>
          </div>

          {/* Transaction History List */}
          <div className="mt-5 space-y-2">
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
              {isHi ? 'लेनदेन का इतिहास' : 'Transaction History'}
            </h4>

            {customerTransactions.length === 0 ? (
              <div className="py-6 text-center text-xs text-zinc-500">
                {isHi ? 'कोई लेनदेन दर्ज नहीं है।' : 'No transactions recorded yet.'}
              </div>
            ) : (
              customerTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 hover:border-zinc-700 transition flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${
                          tx.type === 'YOU_GAVE'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        {tx.type === 'YOU_GAVE'
                          ? isHi
                            ? 'उधार दिया'
                            : 'You Gave'
                          : isHi
                          ? 'जमा हुआ'
                          : 'You Got'}
                      </span>
                      <span className="text-[10px] text-zinc-500">{tx.date}</span>
                    </div>
                    {tx.description && (
                      <p className="text-xs text-zinc-300 mt-1 font-medium">{tx.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-black font-mono ${
                        tx.type === 'YOU_GAVE' ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {tx.type === 'YOU_GAVE' ? '+' : '-'} {formatINR(tx.amount)}
                    </span>
                    <button
                      onClick={() => onDeleteTransaction(tx.id)}
                      className="text-zinc-600 hover:text-rose-400 p-1 transition"
                      title="Delete Entry"
                    >
                      <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* CUSTOMERS LIST VIEW */
        <div className="glass-panel border border-zinc-800 rounded-2xl p-3 shadow-xl text-zinc-100 animate-card-enter">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-zinc-800">
            <div>
              <h3 className="text-[18px] font-bold text-white flex flex-wrap items-center gap-2 leading-tight">
                {isHi ? 'ग्राहक खाता बही' : 'Customer Ledger'}
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                  {customers.length}
                </span>
                {overdueAlertCount > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 font-semibold tabular-nums">
                    {isHi
                      ? `${overdueAlertCount} अतिदेय > ${formatINR(overdueThreshold)}`
                      : `${overdueAlertCount} Overdue > ${formatINR(overdueThreshold)}`}
                  </span>
                )}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi
                  ? `उधार व जमा का दैनिक हिसाब • अलर्ट सीमा ${formatINR(overdueThreshold)}`
                  : `Daily credit & debit records • Alert above ${formatINR(overdueThreshold)}`}
              </p>
            </div>

            <button
              onClick={() => setShowAddCustomer(true)}
              className="self-start sm:self-center px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-600/20 transition active:scale-95"
            >
              <UserPlus width={16} height={16} className="w-3.5 h-3.5" />
              {isHi ? 'नया ग्राहक जोड़ें' : 'Add Customer'}
            </button>
          </div>

          {/* Search & Status Filters */}
          <div className="mt-2.5 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search width={16} height={16} className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isHi ? 'ग्राहक नाम या मोबाइल खोजें...' : 'Search customer or phone...'}
                className="w-full h-9 pl-8 pr-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            <div className="flex gap-1 overflow-x-auto text-[11px]">
              {(['ALL', 'RECEIVABLE', 'OVERDUE', 'PAYABLE', 'SETTLED'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  data-filter-pill={mode}
                  onClick={() => setFilterType(mode)}
                  className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap border transition flex items-center gap-1 ${
                    filterType === mode
                      ? mode === 'OVERDUE'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/45'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : mode === 'OVERDUE' && overdueDateCount > 0
                      ? 'bg-rose-950/30 text-rose-300/90 border-rose-500/30 hover:text-rose-200'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  <span>
                    {mode === 'ALL'
                      ? isHi
                        ? 'सभी'
                        : 'All'
                      : mode === 'RECEIVABLE'
                      ? isHi
                        ? 'लेना है'
                        : "You'll Get"
                      : mode === 'OVERDUE'
                      ? isHi
                        ? 'केवल अतिदेय'
                        : 'Overdue Only'
                      : mode === 'PAYABLE'
                      ? isHi
                        ? 'देना है'
                        : "You'll Give"
                      : isHi
                      ? 'बराबर'
                      : 'Settled'}
                  </span>
                  {mode === 'OVERDUE' && overdueDateCount > 0 && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-rose-500/25 text-rose-200 font-bold tabular-nums">
                      {overdueDateCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Category, Location & Tag Organization Filters */}
          {(filterOptions.businessTypes.length > 0 ||
            filterOptions.locations.length > 0 ||
            filterOptions.tags.length > 0) && (
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              <select
                value={businessTypeFilter}
                onChange={(e) => setBusinessTypeFilter(e.target.value)}
                aria-label={isHi ? 'व्यापार प्रकार फ़िल्टर' : 'Filter by business type'}
                className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700/80 text-[11px] text-zinc-200 focus:outline-none focus:border-cyan-400"
              >
                <option value="ALL">{isHi ? 'सभी व्यापार प्रकार' : 'All Business Types'}</option>
                {filterOptions.businessTypes.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>

              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                aria-label={isHi ? 'स्थान फ़िल्टर' : 'Filter by location'}
                className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700/80 text-[11px] text-zinc-200 focus:outline-none focus:border-cyan-400"
              >
                <option value="ALL">{isHi ? 'सभी स्थान / क्षेत्र' : 'All Locations'}</option>
                {filterOptions.locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <div className="col-span-2 sm:col-span-1 flex gap-1.5">
                <select
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  aria-label={isHi ? 'टैग फ़िल्टर' : 'Filter by tag'}
                  className="flex-1 h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700/80 text-[11px] text-zinc-200 focus:outline-none focus:border-cyan-400"
                >
                  <option value="ALL">{isHi ? 'सभी टैग' : 'All Tags'}</option>
                  {filterOptions.tags.map((tg) => (
                    <option key={tg} value={tg}>
                      #{tg}
                    </option>
                  ))}
                </select>
                {(businessTypeFilter !== 'ALL' || locationFilter !== 'ALL' || tagFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setBusinessTypeFilter('ALL');
                      setLocationFilter('ALL');
                      setTagFilter('ALL');
                    }}
                    className="px-2.5 h-9 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-300 border border-zinc-700"
                  >
                    {isHi ? 'साफ़' : 'Reset'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Customer Cards with 1-Tap WhatsApp + SMS Udhaar Reminder per Row */}
          <div className="mt-2.5 space-y-2">
            {filteredCustomers.length === 0 ? (
              <div className="py-5 text-center text-zinc-500 text-xs">
                {isHi
                  ? 'कोई ग्राहक खाता नहीं मिला। नया ग्राहक जोड़ें!'
                  : 'No customer accounts found. Add one above!'}
              </div>
            ) : (
              filteredCustomers.map((cust) => {
                const creditBadge = evaluateCustomerCreditBadge(
                  cust,
                  overdueThreshold,
                  todayStr
                );
                return (
                <div
                  key={cust.id}
                  className="w-full p-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800 hover:border-cyan-500/40 transition flex items-center justify-between gap-2 group"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerId(cust.id)}
                    className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 flex items-center justify-center font-bold text-xs text-amber-300 flex-shrink-0">
                        {isValidPhotoDataUrl(cust.photoDataUrl) ? (
                          <img
                            src={cust.photoDataUrl}
                            alt={cust.name}
                            loading="eager"
                            decoding="sync"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          getCustomerInitials(cust.name)
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition truncate">
                          {cust.name}
                        </h4>
                        <p className="text-[10px] text-zinc-400 font-mono truncate">
                          {cust.phone || (isHi ? 'नंबर नहीं' : 'No phone')}
                          {cust.dueDate ? ` • ${isHi ? 'देय' : 'Due'} ${cust.dueDate}` : ''}
                        </p>
                        {(cust.businessType || cust.location || (cust.tags && cust.tags.length > 0)) && (
                          <p className="text-[10px] text-cyan-300/90 truncate mt-0.5">
                            {[
                              cust.businessType,
                              cust.location,
                              ...(cust.tags || []).map((t) => `#${t}`),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <div
                        data-credit-badge={
                          creditBadge.shouldPulse
                            ? 'overdue-pulse'
                            : cust.runningBalance > 0
                            ? 'receivable'
                            : cust.runningBalance < 0
                            ? 'payable'
                            : 'settled'
                        }
                        className={`px-2 py-1 rounded-lg border text-right transition-colors ${
                          creditBadge.shouldPulse
                            ? 'bg-rose-500/15 border-rose-500/50 text-rose-300 credit-badge-overdue-pulse'
                            : cust.runningBalance > 0
                            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                            : cust.runningBalance < 0
                            ? 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                            : 'bg-zinc-900/80 border-zinc-800 text-zinc-400'
                        }`}
                      >
                        <span className="text-xs font-black font-mono tabular-nums block leading-tight">
                          {cust.runningBalance > 0
                            ? `+${formatINR(cust.runningBalance)}`
                            : cust.runningBalance < 0
                            ? `-${formatINR(Math.abs(cust.runningBalance))}`
                            : formatINR(0)}
                        </span>
                        <span
                          className={`text-[9px] font-semibold block leading-tight ${
                            creditBadge.shouldPulse ? 'text-rose-200' : 'text-zinc-400'
                          }`}
                        >
                          {creditBadge.shouldPulse
                            ? creditBadge.isOverdueDate
                              ? isHi
                                ? 'अतिदेय'
                                : 'Overdue'
                              : isHi
                              ? 'सीमा पार'
                              : 'Overdue Limit'
                            : cust.runningBalance > 0
                            ? isHi
                              ? 'लेना है'
                              : "You'll Get"
                            : cust.runningBalance < 0
                            ? isHi
                              ? 'देना है'
                              : "You'll Give"
                            : isHi
                            ? 'बराबर'
                            : 'Settled'}
                        </span>
                      </div>
                      <ChevronRight width={16} height={16} className="w-4 h-4 text-zinc-600 group-hover:text-cyan-400 transition" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSendReminder(cust)}
                    className="px-2 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/35 text-[10px] font-bold flex items-center gap-1 flex-shrink-0 transition active:scale-95"
                    title={isHi ? 'व्हाट्सएप उधार रिमाइंडर भेजें' : 'Send 1-Tap WhatsApp Reminder'}
                    aria-label={`WhatsApp reminder for ${cust.name}`}
                  >
                    <MessageSquare width={16} height={16} className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">{isHi ? 'तगादा' : 'Remind'}</span>
                  </button>

                  {/* One-Tap SMS Reminder Button Next to Balance */}
                  <a
                    href={getKhataSmsUrl(cust.phone, cust.name, cust.runningBalance, shop, lang)}
                    onClick={() => handleSmsCopyFeedback(cust)}
                    className="px-2 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/35 text-[10px] font-bold flex items-center gap-1 flex-shrink-0 transition active:scale-95"
                    title={isHi ? 'SMS उधार रिमाइंडर भेजें' : 'Send 1-Tap SMS Reminder'}
                    aria-label={`SMS reminder for ${cust.name}`}
                  >
                    {smsSentId === cust.id ? (
                      <Check width={16} height={16} className="w-3.5 h-3.5 text-cyan-200" />
                    ) : (
                      <Smartphone width={16} height={16} className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden xs:inline">SMS</span>
                  </a>
                </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* COMPACT KHARCHA / EXPENSES TRACKER + REAL NET PROFIT READOUT */}
      <ExpenseKharchaCard
        bills={bills}
        expenses={expenses}
        lang={lang}
        onAddExpense={onAddExpense}
        onDeleteExpense={onDeleteExpense}
      />

      {/* ALWAYS-VISIBLE 6 STACKED KHATA LEDGER MODULES */}
      <KhataModules
        customers={customers}
        transactions={transactions}
        suppliers={suppliers}
        supplierTxs={supplierTxs}
        cashbook={cashbook}
        shop={shop}
        lang={lang}
        onUpdateCustomerDueDate={onUpdateCustomerDueDate}
        onAddTransaction={onAddTransaction}
        onAddSupplier={onAddSupplier}
        onAddSupplierTx={onAddSupplierTx}
        onDeleteSupplier={onDeleteSupplier}
        onAddCashbookEntry={onAddCashbookEntry}
        onDeleteCashbookEntry={onDeleteCashbookEntry}
        onBackupExported={onBackupExported}
      />

      {/* SINGLE CLEAN 300x250 ADSTERRA CONTAINER STRICTLY BELOW SECTION 6 */}
      <div
        className="flex flex-col items-center justify-center text-center"
        style={{ margin: '10px auto 4px auto', width: 300 }}
      >
        <iframe
          title="Sponsored Container"
          srcDoc={
            '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:0;background:transparent;width:300px;height:250px;overflow:hidden;}</style></head><body>' +
            "<script>window.atOptions = {  'key' : '6c01709dbb9c8d3648fbd2d9e8c314a3',  'format' : 'iframe',  'height' : 250,  'width' : 300,  'params' : {}};var parts = [  'https:',  '',  'bauval.org',  '22',  '6c01709dbb9c8d3648fbd2d9e8c314a3'];var s = document.createElement('script');s.setAttribute('data-cfasync', 'false');s.src = parts.join('/');document.body.appendChild(s);</script>" +
            '</body></html>'
          }
          sandbox="allow-scripts allow-same-origin"
          width={300}
          height={250}
          style={{
            width: '300px',
            height: '250px',
            background: 'transparent',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '10px',
            display: 'block',
          }}
        />
        <div className="mt-1.5 text-[10px] text-zinc-500 font-medium tracking-wide">
          Sponsored • RR Tech Labs
        </div>
      </div>

      {/* ADD CUSTOMER MODAL */}
      {showAddCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm glass-panel border border-cyan-500/30 rounded-2xl p-4 shadow-2xl text-zinc-100">
            <h3 className="text-[18px] font-bold text-white mb-3">
              {isHi ? 'नया ग्राहक खाता जोड़ें' : 'Add New Customer Account'}
            </h3>
            <form onSubmit={handleCreateCustomer} className="space-y-3">
              {/* Customer Profile Photo Capture / Upload */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-zinc-800 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
                  {newCustPhoto ? (
                    <img src={newCustPhoto} alt="Customer preview" loading="eager" decoding="sync" className="w-full h-full object-cover" />
                  ) : (
                    <Camera width={16} height={16} className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-semibold text-zinc-200 block">
                    {isHi ? 'ग्राहक प्रोफ़ाइल फ़ोटो (वैकल्पिक)' : 'Customer Profile Photo (Optional)'}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => addPhotoInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 border border-cyan-500/40 text-[10px] font-bold flex items-center gap-1"
                    >
                      <Camera width={16} height={16} className="w-3 h-3" />
                      {isHi ? 'फ़ोटो चुनें / कैमरा' : 'Upload / Capture'}
                    </button>
                    {newCustPhoto && (
                      <button
                        type="button"
                        onClick={() => setNewCustPhoto(undefined)}
                        className="px-2 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-[10px]"
                      >
                        {isHi ? 'हटाएं' : 'Remove'}
                      </button>
                    )}
                  </div>
                  <input
                    ref={addPhotoInputRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handleSelectPhotoForNewCustomer}
                    className="hidden"
                    aria-label={isHi ? 'ग्राहक फ़ोटो चुनें' : 'Choose customer profile photo'}
                  />
                  {photoError && <p className="text-[10px] text-rose-400 mt-1">{photoError}</p>}
                </div>
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'ग्राहक का नाम *' : 'Customer Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'मोबाइल नंबर (10 अंक)' : 'Mobile Phone (10 digits)'}
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'पता / नोट (वैकल्पिक)' : 'Address / Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  placeholder="e.g. Main Market, Shop 4"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">
                    {isHi ? 'व्यापार प्रकार (Category)' : 'Business Type'}
                  </label>
                  <select
                    value={newCustBusinessType}
                    onChange={(e) => setNewCustBusinessType(e.target.value)}
                    aria-label={isHi ? 'नए ग्राहक का व्यापार प्रकार' : 'New customer business type'}
                    className="w-full h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="">{isHi ? 'वैकल्पिक' : 'Optional'}</option>
                    {CUSTOMER_BUSINESS_TYPES.map((bt) => (
                      <option key={bt} value={bt}>
                        {bt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">
                    {isHi ? 'स्थान / क्षेत्र (Location)' : 'Location / Area'}
                  </label>
                  <input
                    type="text"
                    value={newCustLocation}
                    onChange={(e) => setNewCustLocation(e.target.value)}
                    placeholder={isHi ? 'उदा: मेन मार्केट' : 'e.g. Main Market'}
                    className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'कस्टम टैग (Tags)' : 'Tags (comma-separated)'}
                </label>
                <input
                  type="text"
                  value={newCustTagsRaw}
                  onChange={(e) => setNewCustTagsRaw(e.target.value)}
                  placeholder="e.g. VIP, Monthly Bill"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {PRESET_CUSTOMER_TAGS.map((tag) => {
                    const active = parseCustomerTags(newCustTagsRaw).some(
                      (t) => t.toLowerCase() === tag.toLowerCase()
                    );
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleNewTagPreset(tag)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                          active
                            ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50'
                            : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-zinc-200'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCustomer(false);
                    setNewCustPhoto(undefined);
                    setPhotoError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-xs"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md"
                >
                  {isHi ? 'सुरक्षित करें' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD TRANSACTION MODAL (YOU GAVE / YOU GOT) */}
      {showAddTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm glass-panel border border-cyan-500/30 rounded-2xl p-3 sm:p-4 shadow-2xl text-zinc-100">
            <h3 className="text-[18px] font-bold text-white mb-1 flex items-center gap-1.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  txType === 'YOU_GAVE' ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
              {txType === 'YOU_GAVE'
                ? isHi
                  ? 'उधार दिया (You Gave)'
                  : 'You Gave (Debit)'
                : isHi
                ? 'जमा प्राप्त हुआ (You Got)'
                : 'You Got (Credit)'}
            </h3>
            <p className="text-[10px] text-zinc-400 mb-2.5">
              {selectedCustomer?.name} {isHi ? 'के खाते में' : 'account'}
            </p>

            <form onSubmit={handleCreateTransaction} className="space-y-2.5">
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'राशि (₹) *' : 'Amount (₹) *'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  autoFocus
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-sm font-bold text-white font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'विवरण / सामान का नाम' : 'Description / Item Note'}
                </label>
                <input
                  type="text"
                  value={txDesc}
                  onChange={(e) => setTxDesc(e.target.value)}
                  placeholder={
                    txType === 'YOU_GAVE'
                      ? isHi
                        ? 'उदा: राशन, कपड़े, 2 बोरी सीमेंट'
                        : 'e.g. Grocery items, Cloth'
                      : isHi
                      ? 'उदा: नकद दिया, फोनपे से भेजा'
                      : 'e.g. Cash payment, PhonePe'
                  }
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  {isHi ? 'दिनांक' : 'Date'}
                </label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTx(false)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-xs"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className={`px-4 py-1.5 rounded-lg text-white font-bold text-xs shadow-md ${
                    txType === 'YOU_GAVE'
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-emerald-600 hover:bg-emerald-500'
                  }`}
                >
                  {isHi ? 'दर्ज करें' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
