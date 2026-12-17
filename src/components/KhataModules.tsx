import React, { useState } from 'react';
import {
  CalendarClock,
  MessageSquare,
  Truck,
  Wallet,
  Zap,
  FileSpreadsheet,
  Printer,
  Plus,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  Send,
  Smartphone,
} from 'lucide-react';
import {
  CashbookEntry,
  Customer,
  KhataTransaction,
  KhataTransactionType,
  Language,
  ShopProfile,
  Supplier,
  SupplierTransaction,
  SupplierTransactionType,
} from '../types';
import { formatINR } from '../utils/billing';
import { buildLedgerCsv, getDueStatus } from '../utils/businessTools';
import { evaluateCustomerCreditBadge, getKhataSmsUrl } from '../utils/khata';

interface KhataModulesProps {
  customers: Customer[];
  transactions: KhataTransaction[];
  suppliers: Supplier[];
  supplierTxs: SupplierTransaction[];
  cashbook: CashbookEntry[];
  shop: ShopProfile;
  lang: Language;
  onUpdateCustomerDueDate: (customerId: string, dueDate: string) => void;
  onAddTransaction: (
    customerId: string,
    type: KhataTransactionType,
    amount: number,
    description: string,
    date?: string
  ) => void;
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
  onBackupExported?: () => void;
}

export const KhataModules: React.FC<KhataModulesProps> = ({
  customers,
  transactions,
  suppliers,
  supplierTxs,
  cashbook,
  shop,
  lang,
  onUpdateCustomerDueDate,
  onAddTransaction,
  onAddSupplier,
  onAddSupplierTx,
  onDeleteSupplier,
  onAddCashbookEntry,
  onDeleteCashbookEntry,
  onBackupExported,
}) => {
  const isHi = lang === 'hi';
  const today = new Date().toISOString().split('T')[0];

  // 1. Due Date Filter
  const [dueFilter, setDueFilter] = useState<'ALL' | 'DUE_TODAY' | 'OVERDUE' | 'UPCOMING'>('ALL');
  const [dueEditCustomerId, setDueEditCustomerId] = useState<string>('');
  const [dueDateInput, setDueDateInput] = useState<string>(today);

  // 2. Bulk WhatsApp Queue Template
  const defaultTemplate = isHi
    ? 'नमस्ते {name} जी, {shop} पर आपकी बकाया राशि {amount} है। कृपया सुविधानुसार भुगतान करें। धन्यवाद!'
    : 'Dear {name}, polite reminder from {shop}: your pending balance is {amount}. Kindly clear at your earliest convenience. Thank you!';
  const [reminderTemplate, setReminderTemplate] = useState<string>(defaultTemplate);

  // 3. Supplier / Thok Khata Form
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCat, setSupCat] = useState('');
  const [activeSupplierId, setActiveSupplierId] = useState<string>('');
  const [supAmount, setSupAmount] = useState('');
  const [supDesc, setSupDesc] = useState('');

  // 4. Daily Shop Cashbook Form
  const [cbType, setCbType] = useState<'IN' | 'OUT'>('OUT');
  const [cbAmount, setCbAmount] = useState('');
  const [cbCategory, setCbCategory] = useState('Tea');
  const [cbNote, setCbNote] = useState('');

  // 5. Quick Khata Entry Templates
  const [quickCustId, setQuickCustId] = useState<string>(customers[0]?.id || '');
  const [quickTxType, setQuickTxType] = useState<KhataTransactionType>('YOU_GAVE');
  const [quickHint, setQuickHint] = useState<string | null>(null);

  // 6. Export CSV / Print Statement
  const [exportCustId, setExportCustId] = useState<string>('ALL');

  const pendingCustomers = customers.filter((c) => c.runningBalance > 0);

  const dueFilteredCustomers = customers.filter((c) => {
    if (c.runningBalance <= 0 && !c.dueDate) return false;
    const status = getDueStatus(c.dueDate, c.runningBalance, today);
    if (dueFilter === 'ALL') return c.runningBalance > 0 || Boolean(c.dueDate);
    return status === dueFilter;
  });

  const handleAssignDueDate = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = dueEditCustomerId || pendingCustomers[0]?.id || customers[0]?.id;
    if (!targetId || !dueDateInput) return;
    onUpdateCustomerDueDate(targetId, dueDateInput);
  };

  const formatTemplateMsg = (cust: Customer) => {
    const shopLabel = shop.shopName || 'BillBook Store';
    return reminderTemplate
      .replace(/\{name\}/g, cust.name)
      .replace(/\{amount\}/g, formatINR(cust.runningBalance))
      .replace(/\{shop\}/g, shopLabel);
  };

  const openWhatsAppWithText = (phone: string, text: string) => {
    const cleanPhone = (phone || '').replace(/\D/g, '');
    const phoneParam = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const url = phoneParam
      ? `https://api.whatsapp.com/send?phone=${phoneParam}&text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  // Supplier totals
  const totalSupplierPayable = suppliers.reduce((sum, s) => sum + Math.max(0, s.runningBalance), 0);

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    onAddSupplier(supName.trim(), supPhone.trim(), supCat.trim());
    setSupName('');
    setSupPhone('');
    setSupCat('');
  };

  const handleRecordSupplierTx = (type: SupplierTransactionType) => {
    const targetSup = activeSupplierId || suppliers[0]?.id;
    const amt = parseFloat(supAmount);
    if (!targetSup || !amt || amt <= 0) return;
    onAddSupplierTx(targetSup, type, amt, supDesc.trim());
    setSupAmount('');
    setSupDesc('');
  };

  // Cashbook totals
  const totalCashIn = cashbook.reduce((s, e) => (e.type === 'IN' ? s + e.amount : s), 0);
  const totalCashOut = cashbook.reduce((s, e) => (e.type === 'OUT' ? s + e.amount : s), 0);
  const netCashInDrawer = totalCashIn - totalCashOut;

  const handleAddCashbook = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(cbAmount);
    if (!amt || amt <= 0) return;
    onAddCashbookEntry({
      type: cbType,
      amount: amt,
      category: cbCategory,
      note: cbNote.trim() || cbCategory,
      date: today,
    });
    setCbAmount('');
    setCbNote('');
  };

  const handleQuickChipTap = (amt: number) => {
    const targetId = quickCustId || customers[0]?.id;
    if (!targetId) {
      setQuickHint(isHi ? 'पहले कम से कम एक ग्राहक जोड़ें' : 'Please add at least one customer first');
      setTimeout(() => setQuickHint(null), 3000);
      return;
    }
    setQuickHint(null);
    onAddTransaction(
      targetId,
      quickTxType,
      amt,
      quickTxType === 'YOU_GAVE' ? `Quick Udhaar ₹${amt}` : `Quick Jama ₹${amt}`,
      today
    );
  };

  const handleDownloadCsv = () => {
    const csv = buildLedgerCsv(
      customers,
      transactions,
      exportCustId === 'ALL' ? undefined : exportCustId
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `billbook_khata_statement_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onBackupExported?.();
  };

  const handlePrintStatement = () => {
    window.print();
  };

  return (
    <div className="space-y-2">
      {/* MODULE 1: DUE DATE & COLLECTION PROMISE TRACKER */}
      <section className="glass-panel border border-purple-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <CalendarClock width={16} height={16} className="w-4 h-4 text-purple-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '1. वसूली तिथि व वादा ट्रैकर' : '1. Due Date & Promise Tracker'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? 'ग्राहक की अगली भुगतान तिथि तय करें' : 'Schedule collection dates per customer'}
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold">
            {dueFilteredCustomers.length}
          </span>
        </div>

        {/* Assign Due Date Row */}
        <form onSubmit={handleAssignDueDate} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            value={dueEditCustomerId || pendingCustomers[0]?.id || customers[0]?.id || ''}
            onChange={(e) => setDueEditCustomerId(e.target.value)}
            aria-label="Select customer for due date"
            className="h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none"
          >
            {customers.length === 0 ? (
              <option value="">{isHi ? 'कोई ग्राहक नहीं' : 'No customers yet'}</option>
            ) : (
              customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({formatINR(c.runningBalance)})
                </option>
              ))
            )}
          </select>

          <input
            type="date"
            value={dueDateInput}
            onChange={(e) => setDueDateInput(e.target.value)}
            aria-label="Collection promise date"
            className="h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white font-mono focus:outline-none"
          />

          <button
            type="submit"
            disabled={customers.length === 0}
            className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs transition active:scale-95"
          >
            {isHi ? 'तिथि सेव करें' : 'Set Promise Date'}
          </button>
        </form>

        {/* Due Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto text-[11px]">
          {(
            [
              { id: 'ALL', label: isHi ? 'सभी बकाया' : 'All Pending' },
              { id: 'DUE_TODAY', label: isHi ? 'आज देय' : 'Due Today' },
              { id: 'OVERDUE', label: isHi ? 'अतिदेय (Overdue)' : 'Overdue' },
              { id: 'UPCOMING', label: isHi ? 'आगामी' : 'Upcoming' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDueFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap border transition ${
                dueFilter === f.id
                  ? 'bg-purple-500/25 text-purple-200 border-purple-400/50'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Due Customers List */}
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {dueFilteredCustomers.length === 0 ? (
            <p className="text-[11px] text-zinc-500 text-center py-3">
              {isHi ? 'इस फ़िल्टर में कोई बकाया नहीं।' : 'No customers match this due filter.'}
            </p>
          ) : (
            dueFilteredCustomers.map((c) => {
              const st = getDueStatus(c.dueDate, c.runningBalance, today);
              const badge = evaluateCustomerCreditBadge(c, shop.overdueCreditThreshold, today);
              return (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{c.name}</span>
                      {st !== 'NONE' && (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${
                            st === 'OVERDUE'
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : st === 'DUE_TODAY'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          }`}
                        >
                          {st === 'OVERDUE'
                            ? 'Overdue'
                            : st === 'DUE_TODAY'
                            ? 'Due Today'
                            : c.dueDate}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      {c.dueDate ? `Promise: ${c.dueDate}` : 'No date set'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      data-due-credit-badge={badge.shouldPulse ? 'overdue-pulse' : 'normal'}
                      className={`text-xs font-black font-mono tabular-nums px-2 py-0.5 rounded-lg border ${
                        badge.shouldPulse
                          ? 'bg-rose-500/15 border-rose-500/50 text-rose-300 credit-badge-overdue-pulse'
                          : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                      }`}
                    >
                      {formatINR(c.runningBalance)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openWhatsAppWithText(c.phone, formatTemplateMsg(c))}
                      className="p-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 transition active:scale-95"
                      title={isHi ? 'व्हाट्सएप रिमाइंडर' : 'Send WhatsApp Reminder'}
                      aria-label={`Send due reminder to ${c.name}`}
                    >
                      <Send width={16} height={16} className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={getKhataSmsUrl(c.phone, c.name, c.runningBalance, shop, lang)}
                      className="p-1.5 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/30 transition active:scale-95 inline-flex items-center justify-center"
                      title={isHi ? 'SMS रिमाइंडर भेजें' : 'Send SMS Reminder'}
                      aria-label={`Send due SMS reminder to ${c.name}`}
                    >
                      <Smartphone width={16} height={16} className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* MODULE 2: BULK WHATSAPP PAYMENT REMINDER QUEUE */}
      <section className="glass-panel border border-emerald-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <MessageSquare width={16} height={16} className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '2. बल्क व्हाट्सएप तगादा कतार' : '2. Bulk WhatsApp Reminder Queue'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? 'कस्टमाइज़ेबल संदेश व 1-टैप रिमाइंडर' : 'Editable template + 1-tap send'}
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
            {pendingCustomers.length} {isHi ? 'लंबित' : 'Pending'}
          </span>
        </div>

        <div>
          <label className="text-[10px] text-zinc-400 block mb-1">
            {isHi ? 'संदेश टेम्पलेट ({name}, {amount}, {shop}):' : 'Message Template ({name}, {amount}, {shop}):'}
          </label>
          <textarea
            rows={2}
            value={reminderTemplate}
            onChange={(e) => setReminderTemplate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-zinc-700 text-[11px] text-zinc-200 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {pendingCustomers.length === 0 ? (
            <p className="text-[11px] text-zinc-500 text-center py-3">
              {isHi ? 'किसी भी ग्राहक पर बकाया राशि शेष नहीं है।' : 'No customers with pending balance right now.'}
            </p>
          ) : (
            pendingCustomers.map((c) => (
              <div
                key={c.id}
                className="p-2.5 rounded-xl bg-zinc-900/75 border border-zinc-800 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="text-xs font-bold text-white block">{c.name}</span>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    {c.phone || 'No phone'} • Due:{' '}
                    <strong className="text-emerald-400">{formatINR(c.runningBalance)}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openWhatsAppWithText(c.phone, formatTemplateMsg(c))}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 shadow transition active:scale-95"
                >
                  <Send width={16} height={16} className="w-3 h-3" />
                  {isHi ? 'भेजें' : 'Send'}
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* MODULE 3: SUPPLIER / THOK KHATA (WHOLESALER PAYABLE LEDGER) */}
      <section className="glass-panel border border-amber-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Truck width={16} height={16} className="w-4 h-4 text-amber-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '3. थोक / सप्लायर खाता (Payable)' : '3. Supplier / Thok Khata'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? 'डिस्ट्रीब्यूटर उधार व पेमेंट हिसाब' : 'Wholesaler credit & payments'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[9px] text-zinc-400 block uppercase">
              {isHi ? 'कुल देना है' : 'Total Payable'}
            </span>
            <span className="text-xs font-black text-amber-400 font-mono">
              {formatINR(totalSupplierPayable)}
            </span>
          </div>
        </div>

        {/* Add Supplier */}
        <form onSubmit={handleCreateSupplier} className="grid grid-cols-3 gap-1.5">
          <input
            type="text"
            value={supName}
            onChange={(e) => setSupName(e.target.value)}
            placeholder={isHi ? 'सप्लायर नाम *' : 'Supplier Name *'}
            className="h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500"
          />
          <input
            type="tel"
            value={supPhone}
            onChange={(e) => setSupPhone(e.target.value)}
            placeholder={isHi ? 'फ़ोन' : 'Phone'}
            className="h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white font-mono placeholder-zinc-500"
          />
          <button
            type="submit"
            className="h-9 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1"
          >
            <Plus width={16} height={16} className="w-3.5 h-3.5" />
            {isHi ? 'जोड़ें' : 'Add'}
          </button>
        </form>

        {/* Record You Bought / You Paid */}
        {suppliers.length > 0 && (
          <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={activeSupplierId || suppliers[0]?.id}
                onChange={(e) => setActiveSupplierId(e.target.value)}
                aria-label="Select supplier"
                className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({formatINR(s.runningBalance)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                value={supAmount}
                onChange={(e) => setSupAmount(e.target.value)}
                placeholder="₹ Amount"
                className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
              />
            </div>
            <input
              type="text"
              value={supDesc}
              onChange={(e) => setSupDesc(e.target.value)}
              placeholder={isHi ? 'सामान / बिल नं विवरण' : 'Stock invoice / note'}
              className="w-full h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleRecordSupplierTx('YOU_BOUGHT')}
                className="py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white font-bold text-[11px]"
              >
                + {isHi ? 'माल खरीदा (You Bought)' : 'You Bought'}
              </button>
              <button
                type="button"
                onClick={() => handleRecordSupplierTx('YOU_PAID')}
                className="py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white font-bold text-[11px]"
              >
                - {isHi ? 'पेमेंट दिया (You Paid)' : 'You Paid'}
              </button>
            </div>
          </div>
        )}

        {/* Supplier List */}
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {suppliers.length === 0 ? (
            <p className="text-[11px] text-zinc-500 text-center py-2">
              {isHi ? 'कोई थोक सप्लायर दर्ज नहीं।' : 'No wholesalers added yet.'}
            </p>
          ) : (
            suppliers.map((s) => {
              const latestTx = supplierTxs.find((t) => t.supplierId === s.id);
              return (
                <div
                  key={s.id}
                  className="p-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-white block">{s.name}</span>
                    <span className="text-[10px] text-zinc-400">
                      {latestTx ? `${latestTx.description || latestTx.type} • ${latestTx.date}` : s.phone || 'Thok'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black font-mono text-amber-400">
                      {formatINR(s.runningBalance)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteSupplier(s.id)}
                      className="text-zinc-500 hover:text-rose-400 p-1"
                      aria-label={`Delete supplier ${s.name}`}
                    >
                      <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* MODULE 4: DAILY SHOP CASHBOOK (IN / OUT REGISTER) */}
      <section className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Wallet width={16} height={16} className="w-4 h-4 text-cyan-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '4. दैनिक दुकान कैशबुक (In / Out)' : '4. Daily Shop Cashbook'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? 'चाय, बिजली, किराया व नकद गल्ला' : 'Cash In / Out & live drawer balance'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[9px] text-zinc-400 block uppercase">Net Drawer</span>
            <span
              className={`text-xs font-black font-mono ${
                netCashInDrawer >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatINR(netCashInDrawer)}
            </span>
          </div>
        </div>

        <form onSubmit={handleAddCashbook} className="space-y-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setCbType('IN')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 ${
                cbType === 'IN'
                  ? 'bg-emerald-600/30 border-emerald-400 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <ArrowDownLeft width={16} height={16} className="w-3.5 h-3.5" />
              Cash In (+)
            </button>
            <button
              type="button"
              onClick={() => setCbType('OUT')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 ${
                cbType === 'OUT'
                  ? 'bg-rose-600/30 border-rose-400 text-rose-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <ArrowUpRight width={16} height={16} className="w-3.5 h-3.5" />
              Cash Out (-)
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <input
              type="number"
              min="0"
              value={cbAmount}
              onChange={(e) => setCbAmount(e.target.value)}
              placeholder="₹ Amount"
              className="h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white font-mono"
            />
            <select
              value={cbCategory}
              onChange={(e) => setCbCategory(e.target.value)}
              aria-label="Cashbook category"
              className="h-9 px-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
            >
              <option value="Tea">Tea / Snacks</option>
              <option value="Electricity">Electricity</option>
              <option value="Rent">Shop Rent</option>
              <option value="Transport">Transport</option>
              <option value="Sale">Misc Income</option>
            </select>
            <button
              type="submit"
              className="h-9 px-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs"
            >
              {isHi ? 'दर्ज करें' : 'Log Entry'}
            </button>
          </div>
          <input
            type="text"
            value={cbNote}
            onChange={(e) => setCbNote(e.target.value)}
            placeholder={isHi ? 'टिप्पणी (वैकल्पिक)' : 'Optional note...'}
            className="w-full h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
          />
        </form>

        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {cashbook.length === 0 ? (
            <p className="text-[11px] text-zinc-500 text-center py-2">
              {isHi ? 'आज कोई कैशबुक एंट्री नहीं।' : 'No cashbook entries logged yet.'}
            </p>
          ) : (
            cashbook.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="p-2 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{entry.category}</span>
                  <span className="text-[10px] text-zinc-400 block">
                    {entry.note} • {entry.date}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono font-bold ${
                      entry.type === 'IN' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {entry.type === 'IN' ? '+' : '-'}
                    {formatINR(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCashbookEntry(entry.id)}
                    className="text-zinc-500 hover:text-rose-400 p-1"
                    aria-label="Delete cashbook entry"
                  >
                    <Trash2 width={16} height={16} className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* MODULE 5: QUICK KHATA ENTRY TEMPLATES (+100, +250, +500, +1000, +2000) */}
      <section className="glass-panel border border-cyan-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Zap width={16} height={16} className="w-4 h-4 text-amber-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '5. त्वरित खाता एंट्री चिप्स' : '5. Quick Khata Entry Templates'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? '1-टैप में तुरंत उधार या जमा जोड़ें' : '1-tap preset amounts for fast counter entry'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            value={quickCustId || customers[0]?.id || ''}
            onChange={(e) => setQuickCustId(e.target.value)}
            aria-label="Select customer for quick entry"
            className="h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
          >
            {customers.length === 0 ? (
              <option value="">{isHi ? 'पहले ग्राहक जोड़ें' : 'Add a customer first'}</option>
            ) : (
              customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({formatINR(c.runningBalance)})
                </option>
              ))
            )}
          </select>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setQuickTxType('YOU_GAVE')}
              className={`flex-1 h-9 rounded-xl text-xs font-bold border ${
                quickTxType === 'YOU_GAVE'
                  ? 'bg-rose-600/30 border-rose-400 text-rose-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              {isHi ? 'उधार दिया' : 'You Gave'}
            </button>
            <button
              type="button"
              onClick={() => setQuickTxType('YOU_GOT')}
              className={`flex-1 h-9 rounded-xl text-xs font-bold border ${
                quickTxType === 'YOU_GOT'
                  ? 'bg-emerald-600/30 border-emerald-400 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              {isHi ? 'जमा मिला' : 'You Got'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[100, 250, 500, 1000, 2000].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => handleQuickChipTap(amt)}
              className={`px-3 py-1.5 rounded-xl font-mono font-bold text-xs border transition active:scale-95 ${
                quickTxType === 'YOU_GAVE'
                  ? 'bg-rose-950/50 hover:bg-rose-900/60 border-rose-500/40 text-rose-200'
                  : 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-500/40 text-emerald-200'
              }`}
            >
              +₹{amt.toLocaleString('en-IN')}
            </button>
          ))}
        </div>
        {quickHint && (
          <p className="text-[11px] text-amber-300 font-medium">{quickHint}</p>
        )}
      </section>

      {/* MODULE 6: FULL LEDGER CSV & PRINTABLE STATEMENT EXPORT */}
      <section className="glass-panel border border-zinc-700/80 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2">
        <div className="hidden print:block text-black pb-2 border-b border-zinc-400 mb-2">
          <div className="font-black text-base uppercase">
            {shop.shopName || 'BillBook: GST & Udhaar Khata'}
          </div>
          {shop.gstin && <div className="text-xs font-mono">GSTIN: {shop.gstin}</div>}
          <div className="text-[11px]">BillBook: GST & Udhaar Khata • by RR Tech Labs</div>
        </div>
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <FileSpreadsheet width={16} height={16} className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {isHi ? '6. पूरा खाता CSV व प्रिंट स्टेटमेंट' : '6. Full Ledger CSV & Statement Export'}
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? 'तारीख-वार रिपोर्ट डाउनलोड या प्रिंट करें' : 'Export real .csv or print statement'}
              </p>
            </div>
          </div>
          <span className="text-[10px] text-zinc-400 font-mono">
            {transactions.length} txns
          </span>
        </div>

        <select
          value={exportCustId}
          onChange={(e) => setExportCustId(e.target.value)}
          aria-label="Filter statement customer"
          className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
        >
          <option value="ALL">
            {isHi ? 'सभी ग्राहकों का पूरा खाता' : 'All Customers Full Statement'}
          </option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({formatINR(c.runningBalance)})
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="btn-3d-pill h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet width={16} height={16} className="w-3.5 h-3.5" />
            {isHi ? 'CSV डाउनलोड' : 'Download CSV'}
          </button>

          <button
            type="button"
            onClick={handlePrintStatement}
            className="btn-3d-pill h-9 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs flex items-center justify-center gap-1.5 border border-zinc-600"
          >
            <Printer width={16} height={16} className="w-3.5 h-3.5" />
            {isHi ? 'स्टेटमेंट प्रिंट' : 'Print Statement'}
          </button>
        </div>
      </section>
    </div>
  );
};
