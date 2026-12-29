/**
 * RR Bill & Udhaar Khata • by RR Tech Labs
 * 100% Offline PWA for Indian Shopkeepers, Freelancers, and Small Businesses
 */

import React, { useState, useEffect } from 'react';
import {
  AppTheme,
  Bill,
  CashbookEntry,
  CatalogItem,
  Customer,
  ExpenseEntry,
  KhataTransaction,
  KhataTransactionType,
  Language,
  SceneMode,
  ShopProfile,
  StaffMember,
  Supplier,
  SupplierTransaction,
  SupplierTransactionType,
  VoiceParsedIntent,
} from './types';
import { Scene3DCanvas } from './components/Scene3DCanvas';
import { SplashScreen } from './components/SplashScreen';
import { StickyHeader } from './components/StickyHeader';
import { BottomNav, TabType } from './components/BottomNav';
import { BillsTab } from './components/BillsTab';
import { KhataTab } from './components/KhataTab';
import { ToolsTab } from './components/ToolsTab';
import { SettingsTab } from './components/SettingsTab';
import { TechLabsHubSheet } from './components/TechLabsHubSheet';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { UPIQRModal } from './components/UPIQRModal';
import { PrintableReceiptModal } from './components/PrintableReceiptModal';
import { DailyBackupBanner } from './components/DailyBackupBanner';
import { calculateCustomerBalance } from './utils/khata';
import {
  buildLedgerCsv,
  deductInventoryForBill,
  isDailyBackupDue,
} from './utils/businessTools';
import { generateInvoiceNumber } from './utils/billing';

const STORAGE_KEYS = {
  SHOP: 'rr_shop_profile_v2',
  BILLS: 'rr_bills_v2',
  CUSTOMERS: 'rr_customers_v2',
  TRANSACTIONS: 'rr_transactions_v2',
  INVENTORY: 'rr_inventory_v2',
  SUPPLIERS: 'rr_suppliers_v2',
  SUPPLIER_TXS: 'rr_supplier_txs_v2',
  CASHBOOK: 'rr_cashbook_v2',
  STAFF: 'rr_staff_v2',
  EXPENSES: 'rr_expenses_v2',
  LAST_BACKUP_AT: 'rr_last_backup_at_v2',
  SCENE: 'rr_scene_mode_v2',
  LANG: 'rr_lang_v2',
  HAPTIC: 'rr_haptic_v2',
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      return JSON.parse(saved) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export default function App() {
  // Permanently locked to Pure AMOLED Black (#000000)
  const theme: AppTheme = 'dark';

  const [sceneMode, setSceneMode] = useState<SceneMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SCENE);
    const parsed = saved ? parseInt(saved, 10) : 1;
    return parsed === 2 || parsed === 3 ? (parsed as SceneMode) : 1;
  });

  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem(STORAGE_KEYS.LANG) as Language) || 'en';
  });

  const [hapticEnabled, setHapticEnabled] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.HAPTIC) !== 'false';
  });

  const [activeTab, setActiveTab] = useState<TabType>('bills');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingSkuInsert, setPendingSkuInsert] = useState<CatalogItem | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.LAST_BACKUP_AT);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });
  const [backupDismissed, setBackupDismissed] = useState(false);

  // Shop Profile (persisted, zero hardcoded details)
  const [shop, setShop] = useState<ShopProfile>(() => {
    const parsed = loadJsonStorage<ShopProfile>(STORAGE_KEYS.SHOP, {
      shopName: '',
      ownerName: '',
      phone: '',
      address: '',
      gstin: '',
      upiId: '',
      invoicePrefix: '',
      termsAndConditions: '',
    });
    if (parsed.ownerName === 'Aditya Verma' && parsed.phone === '9876543210') {
      return {
        shopName: '',
        ownerName: '',
        phone: '',
        address: '',
        gstin: '',
        upiId: '',
        invoicePrefix: '',
      };
    }
    return parsed;
  });

  // Core persisted records
  const [bills, setBills] = useState<Bill[]>(() => loadJsonStorage<Bill[]>(STORAGE_KEYS.BILLS, []));
  const [customers, setCustomers] = useState<Customer[]>(() =>
    loadJsonStorage<Customer[]>(STORAGE_KEYS.CUSTOMERS, [])
  );
  const [transactions, setTransactions] = useState<KhataTransaction[]>(() =>
    loadJsonStorage<KhataTransaction[]>(STORAGE_KEYS.TRANSACTIONS, [])
  );

  // Inventory / SKU Catalog, Suppliers, Cashbook, Staff, Expenses (all persisted in localStorage)
  const [catalog, setCatalog] = useState<CatalogItem[]>(() =>
    loadJsonStorage<CatalogItem[]>(STORAGE_KEYS.INVENTORY, [])
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    loadJsonStorage<Supplier[]>(STORAGE_KEYS.SUPPLIERS, [])
  );
  const [supplierTxs, setSupplierTxs] = useState<SupplierTransaction[]>(() =>
    loadJsonStorage<SupplierTransaction[]>(STORAGE_KEYS.SUPPLIER_TXS, [])
  );
  const [cashbook, setCashbook] = useState<CashbookEntry[]>(() =>
    loadJsonStorage<CashbookEntry[]>(STORAGE_KEYS.CASHBOOK, [])
  );
  const [staff, setStaff] = useState<StaffMember[]>(() =>
    loadJsonStorage<StaffMember[]>(STORAGE_KEYS.STAFF, [])
  );
  const [expenses, setExpenses] = useState<ExpenseEntry[]>(() =>
    loadJsonStorage<ExpenseEntry[]>(STORAGE_KEYS.EXPENSES, [])
  );

  // Modals state
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [qrModal, setQrModal] = useState<{ isOpen: boolean; amount: number; invoiceNo: string }>({
    isOpen: false,
    amount: 0,
    invoiceNo: '',
  });
  const [printModal, setPrintModal] = useState<{ isOpen: boolean; bill: Bill | null }>({
    isOpen: false,
    bill: null,
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHOP, JSON.stringify(shop));
  }, [shop]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(catalog));
  }, [catalog]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SUPPLIER_TXS, JSON.stringify(supplierTxs));
  }, [supplierTxs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CASHBOOK, JSON.stringify(cashbook));
  }, [cashbook]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(staff));
  }, [staff]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.body.style.backgroundColor = '#000000';

    const syncVisibilityPause = () => {
      document.documentElement.classList.toggle('anim-paused', document.hidden);
    };
    syncVisibilityPause();
    document.addEventListener('visibilitychange', syncVisibilityPause);
    return () => document.removeEventListener('visibilitychange', syncVisibilityPause);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SCENE, sceneMode.toString());
  }, [sceneMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LANG, lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HAPTIC, hapticEnabled.toString());
  }, [hapticEnabled]);

  const triggerHaptic = () => {
    if (hapticEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 2500);
  };

  // Cycle ONLY the 3 live 3D scenes behind frosted cards
  const handleToggleThemeAndScene = () => {
    triggerHaptic();
    if (sceneMode === 1) {
      setSceneMode(2);
      showToast(
        lang === 'hi'
          ? 'पन्ना व स्वर्ण गिरती पत्तियां'
          : 'Falling Emerald & Gold Leaves'
      );
    } else if (sceneMode === 2) {
      setSceneMode(3);
      showToast(
        lang === 'hi'
          ? 'रोटेटिंग स्क्वायर साइबर ग्रिड'
          : 'Rotating Square Cyber Grid'
      );
    } else {
      setSceneMode(1);
      showToast(
        lang === 'hi'
          ? 'कॉस्मिक गैलेक्सी'
          : 'Cosmic Galaxy'
      );
    }
  };

  const handleToggleLanguage = () => {
    triggerHaptic();
    const nextLang = lang === 'en' ? 'hi' : 'en';
    setLang(nextLang);
    showToast(nextLang === 'hi' ? 'भाषा: हिंदी' : 'Language: English');
  };

  const handleOpenHub = () => {
    triggerHaptic();
    setIsHubOpen(true);
  };

  const markBackupExported = () => {
    const now = Date.now();
    setLastBackupAt(now);
    setBackupDismissed(false);
    localStorage.setItem(STORAGE_KEYS.LAST_BACKUP_AT, String(now));
  };

  const handleQuickExportJson = () => {
    triggerHaptic();
    const backupData = {
      app: 'BillBook: GST & Udhaar Khata',
      version: '2.5.0',
      exportedAt: new Date().toISOString(),
      shop,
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
    markBackupExported();
    showToast(lang === 'hi' ? 'दैनिक JSON बैकअप सुरक्षित!' : 'Daily JSON backup saved!');
  };

  const handleQuickExportCsv = () => {
    triggerHaptic();
    const csv = buildLedgerCsv(customers, transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rr_khata_ledger_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    markBackupExported();
    showToast(lang === 'hi' ? 'लेजर CSV एक्सपोर्ट हो गया!' : 'Ledger CSV exported!');
  };

  // Khata Operations
  const handleAddCustomer = (
    name: string,
    phone: string,
    address?: string,
    photoDataUrl?: string,
    meta?: { businessType?: string; location?: string; tags?: string[] }
  ): string => {
    triggerHaptic();
    const newId = 'c_' + Date.now();
    const newCustomer: Customer = {
      id: newId,
      name,
      phone,
      address,
      photoDataUrl,
      businessType: meta?.businessType || undefined,
      location: meta?.location || undefined,
      tags: meta?.tags && meta.tags.length > 0 ? meta.tags : undefined,
      runningBalance: 0,
      lastTransactionAt: Date.now(),
      createdAt: Date.now(),
    };
    setCustomers((prev) => [newCustomer, ...prev]);
    showToast(lang === 'hi' ? `नया खाता: ${name}` : `Added Customer: ${name}`);
    return newId;
  };

  const handleUpdateCustomerPhoto = (customerId: string, photoDataUrl?: string) => {
    triggerHaptic();
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, photoDataUrl } : c))
    );
    showToast(
      photoDataUrl
        ? lang === 'hi'
          ? 'ग्राहक फ़ोटो अपडेट हुई'
          : 'Customer photo saved'
        : lang === 'hi'
        ? 'ग्राहक फ़ोटो हटाई गई'
        : 'Customer photo removed'
    );
  };

  const handleUpdateCustomerDueDate = (customerId: string, dueDate: string) => {
    triggerHaptic();
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, dueDate } : c))
    );
    showToast(lang === 'hi' ? 'वसूली तिथि सेव हुई' : 'Due promise date saved');
  };

  const handleUpdateCustomerMeta = (
    customerId: string,
    meta: { businessType?: string; location?: string; tags?: string[] }
  ) => {
    triggerHaptic();
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? {
              ...c,
              businessType: meta.businessType || undefined,
              location: meta.location || undefined,
              tags: meta.tags && meta.tags.length > 0 ? meta.tags : undefined,
            }
          : c
      )
    );
    showToast(lang === 'hi' ? 'ग्राहक श्रेणी व टैग अपडेट हुए' : 'Customer category & tags updated');
  };

  const handleAddKhataTransaction = (
    customerId: string,
    type: KhataTransactionType,
    amount: number,
    description: string,
    date?: string,
    customerFallback?: { name: string; phone?: string; dueDate?: string }
  ) => {
    triggerHaptic();
    const customer = customers.find((c) => c.id === customerId) || customerFallback;
    if (!customer) return;

    const newTx: KhataTransaction = {
      id: 'tx_' + Date.now(),
      customerId,
      customerName: customer.name,
      customerPhone: customer.phone || '',
      type,
      amount,
      description: description || (type === 'YOU_GAVE' ? 'Udhaar diya' : 'Payment received'),
      date: date || new Date().toISOString().split('T')[0],
      createdAt: Date.now(),
    };

    const nextTxs = [newTx, ...transactions];
    setTransactions(nextTxs);

    const custTxs = nextTxs.filter((t) => t.customerId === customerId);
    const newBalance = calculateCustomerBalance(custTxs);

    setCustomers((prev) => {
      const exists = prev.some((c) => c.id === customerId);
      if (!exists && customerFallback) {
        const newCust: Customer = {
          id: customerId,
          name: customerFallback.name,
          phone: customerFallback.phone || '',
          dueDate: customerFallback.dueDate || undefined,
          runningBalance: newBalance,
          lastTransactionAt: Date.now(),
          createdAt: Date.now(),
        };
        return [newCust, ...prev];
      }
      return prev.map((c) =>
        c.id === customerId
          ? {
              ...c,
              dueDate: customerFallback?.dueDate || c.dueDate,
              runningBalance: newBalance,
              lastTransactionAt: Date.now(),
            }
          : c
      );
    });

    showToast(
      type === 'YOU_GAVE'
        ? lang === 'hi'
          ? `उधार दर्ज: ₹${amount}`
          : `Recorded Udhaar: ₹${amount}`
        : lang === 'hi'
        ? `जमा दर्ज: ₹${amount}`
        : `Recorded Payment: ₹${amount}`
    );
  };

  const handleDeleteCustomer = (customerId: string) => {
    triggerHaptic();
    setCustomers((prev) => prev.filter((c) => c.id !== customerId));
    setTransactions((prev) => prev.filter((t) => t.customerId !== customerId));
    showToast(lang === 'hi' ? 'ग्राहक खाता हटाया गया' : 'Customer deleted');
  };

  const handleDeleteTransaction = (txId: string) => {
    triggerHaptic();
    const tx = transactions.find((t) => t.id === txId);
    if (!tx) return;

    const nextTxs = transactions.filter((t) => t.id !== txId);
    setTransactions(nextTxs);

    const custTxs = nextTxs.filter((t) => t.customerId === tx.customerId);
    const newBalance = calculateCustomerBalance(custTxs);

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === tx.customerId
          ? { ...c, runningBalance: newBalance, lastTransactionAt: Date.now() }
          : c
      )
    );
    showToast(lang === 'hi' ? 'लेनदेन हटाया गया' : 'Transaction deleted');
  };

  // Supplier / Thok Khata Operations
  const handleAddSupplier = (name: string, phone: string, category?: string) => {
    triggerHaptic();
    const newSup: Supplier = {
      id: 'sup_' + Date.now(),
      name,
      phone,
      category,
      runningBalance: 0,
      lastTransactionAt: Date.now(),
      createdAt: Date.now(),
    };
    setSuppliers((prev) => [newSup, ...prev]);
    showToast(lang === 'hi' ? `थोक सप्लायर: ${name}` : `Added Supplier: ${name}`);
  };

  const handleAddSupplierTx = (
    supplierId: string,
    type: SupplierTransactionType,
    amount: number,
    description: string
  ) => {
    triggerHaptic();
    const sup = suppliers.find((s) => s.id === supplierId);
    if (!sup) return;
    const newTx: SupplierTransaction = {
      id: 'stx_' + Date.now(),
      supplierId,
      supplierName: sup.name,
      type,
      amount,
      date: new Date().toISOString().split('T')[0],
      description: description || (type === 'YOU_BOUGHT' ? 'Stock purchase' : 'Payment sent'),
      createdAt: Date.now(),
    };
    const nextTxs = [newTx, ...supplierTxs];
    setSupplierTxs(nextTxs);
    const bal = nextTxs
      .filter((t) => t.supplierId === supplierId)
      .reduce((acc, t) => (t.type === 'YOU_BOUGHT' ? acc + t.amount : acc - t.amount), 0);
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === supplierId ? { ...s, runningBalance: bal, lastTransactionAt: Date.now() } : s
      )
    );
  };

  const handleDeleteSupplier = (supplierId: string) => {
    triggerHaptic();
    setSuppliers((prev) => prev.filter((s) => s.id !== supplierId));
    setSupplierTxs((prev) => prev.filter((t) => t.supplierId !== supplierId));
  };

  // Cashbook Operations
  const handleAddCashbookEntry = (entry: Omit<CashbookEntry, 'id' | 'createdAt'>) => {
    triggerHaptic();
    setCashbook((prev) => [
      { ...entry, id: 'cb_' + Date.now(), createdAt: Date.now() },
      ...prev,
    ]);
  };

  const handleDeleteCashbookEntry = (entryId: string) => {
    triggerHaptic();
    setCashbook((prev) => prev.filter((e) => e.id !== entryId));
  };

  // Inventory / SKU Catalog Operations
  const handleAddCatalogItem = (item: Omit<CatalogItem, 'id'>) => {
    triggerHaptic();
    setCatalog((prev) => [{ ...item, id: 'sku_' + Date.now() }, ...prev]);
    showToast(lang === 'hi' ? `SKU जोड़ा गया: ${item.name}` : `Saved SKU: ${item.name}`);
  };

  const handleUpdateCatalogStock = (id: string, delta: number) => {
    triggerHaptic();
    setCatalog((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, stockQty: Math.max(0, c.stockQty + delta) } : c
      )
    );
  };

  const handleDeleteCatalogItem = (id: string) => {
    triggerHaptic();
    setCatalog((prev) => prev.filter((c) => c.id !== id));
  };

  const handleInsertSkuToBill = (item: CatalogItem) => {
    triggerHaptic();
    setPendingSkuInsert(item);
    setActiveTab('bills');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(lang === 'hi' ? `बिल में जोड़ा: ${item.name}` : `Added ${item.name} to Bill`);
  };

  // Staff Operations
  const handleAddStaff = (name: string, role: string, dailyWage: number) => {
    triggerHaptic();
    const newMember: StaffMember = {
      id: 'st_' + Date.now(),
      name,
      role,
      dailyWage,
      attendance: {},
      kharchiTotal: 0,
      kharchiLog: [],
      createdAt: Date.now(),
    };
    setStaff((prev) => [newMember, ...prev]);
  };

  const handleMarkAttendance = (staffId: string, date: string, status: 'P' | 'H' | 'A') => {
    triggerHaptic();
    setStaff((prev) =>
      prev.map((s) =>
        s.id === staffId ? { ...s, attendance: { ...s.attendance, [date]: status } } : s
      )
    );
  };

  const handleAddKharchi = (staffId: string, amount: number, note: string) => {
    triggerHaptic();
    const today = new Date().toISOString().split('T')[0];
    setStaff((prev) =>
      prev.map((s) =>
        s.id === staffId
          ? {
              ...s,
              kharchiTotal: s.kharchiTotal + amount,
              kharchiLog: [
                { id: 'kh_' + Date.now(), amount, note, date: today },
                ...s.kharchiLog,
              ],
            }
          : s
      )
    );
  };

  const handleDeleteStaff = (staffId: string) => {
    triggerHaptic();
    setStaff((prev) => prev.filter((s) => s.id !== staffId));
  };

  // Expense Operations
  const handleAddExpense = (entry: Omit<ExpenseEntry, 'id' | 'createdAt'>) => {
    triggerHaptic();
    setExpenses((prev) => [
      { ...entry, id: 'ex_' + Date.now(), createdAt: Date.now() },
      ...prev,
    ]);
  };

  const handleDeleteExpense = (id: string) => {
    triggerHaptic();
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  // Bill Operations (with automatic Inventory Deduction!)
  const handleSaveBill = (newBill: Bill, autoKhata: boolean) => {
    triggerHaptic();
    setBills((prev) => [newBill, ...prev]);

    // Auto-deduct stock from matching catalog items
    setCatalog((prev) => deductInventoryForBill(prev, newBill.items));

    // If Credit bill and customer specified, record remaining balance in customer's Khata
    if (autoKhata && newBill.customerName) {
      const paidNow = Math.min(newBill.totalAmount, Math.max(0, newBill.paidAmount || 0));
      const remainingDue = Math.max(0, newBill.totalAmount - paidNow);

      if (remainingDue > 0) {
        const cust = customers.find(
          (c) =>
            c.name.toLowerCase() === newBill.customerName.toLowerCase() ||
            (newBill.customerPhone && c.phone === newBill.customerPhone)
        );

        const custId = cust?.id || 'c_' + Date.now();
        const txNote =
          paidNow > 0
            ? `Bill #${newBill.invoiceNumber} (Paid ₹${paidNow})`
            : `Bill #${newBill.invoiceNumber}`;

        handleAddKhataTransaction(
          custId,
          'YOU_GAVE',
          remainingDue,
          txNote,
          newBill.date,
          {
            name: newBill.customerName,
            phone: newBill.customerPhone || '',
            dueDate: newBill.dueDate,
          }
        );
      }
    }

    showToast(
      lang === 'hi'
        ? `बिल #${newBill.invoiceNumber} सुरक्षित हुआ`
        : `Saved Invoice #${newBill.invoiceNumber}`
    );
  };

  const handleDeleteBill = (billId: string) => {
    triggerHaptic();
    setBills((prev) => prev.filter((b) => b.id !== billId));
    showToast(lang === 'hi' ? 'बिल हटाया गया' : 'Bill deleted');
  };

  // Voice quick entry intent handler
  const handleApplyVoiceIntent = (intent: VoiceParsedIntent) => {
    triggerHaptic();
    if ((intent.intent === 'KHATA_YOU_GAVE' || intent.intent === 'KHATA_YOU_GOT') && intent.amount) {
      const custName = intent.customerName || (lang === 'hi' ? 'ग्राहक' : 'Customer');
      const cust = customers.find((c) => c.name.toLowerCase() === custName.toLowerCase());
      const custId = cust?.id || 'c_' + Date.now();
      const txType: KhataTransactionType =
        intent.intent === 'KHATA_YOU_GAVE' ? 'YOU_GAVE' : 'YOU_GOT';
      handleAddKhataTransaction(
        custId,
        txType,
        intent.amount,
        intent.notes || 'Voice Entry',
        undefined,
        { name: custName, phone: cust?.phone || '' }
      );
      setActiveTab('khata');
      showToast(
        txType === 'YOU_GAVE'
          ? lang === 'hi'
            ? `सेव्ड उधार: ${custName} • ₹${intent.amount}`
            : `Saved Udhaar: ${custName} • ₹${intent.amount}`
          : lang === 'hi'
          ? `सेव्ड जमा: ${custName} • ₹${intent.amount}`
          : `Saved Jama: ${custName} • ₹${intent.amount}`
      );
    } else if (intent.intent === 'NEW_BILL' && intent.amount) {
      const partyName = intent.customerName || (lang === 'hi' ? 'नकद ग्राहक' : 'Walk-in');
      const newBill: Bill = {
        id: 'b_' + Date.now(),
        invoiceNumber: generateInvoiceNumber(bills.length, shop.invoicePrefix),
        date: new Date().toISOString().split('T')[0],
        customerName: partyName,
        customerPhone: '',
        items: [
          {
            id: '1',
            name: 'Voice Item',
            qty: 1,
            rate: intent.amount,
            discountPercent: 0,
            amount: intent.amount,
          },
        ],
        subtotal: intent.amount,
        discountTotal: 0,
        taxType: 'NONE',
        taxRate: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalAmount: intent.amount,
        paymentStatus: intent.paymentStatus || 'Cash',
        createdAt: Date.now(),
      };
      handleSaveBill(newBill, newBill.paymentStatus === 'Credit');
      setActiveTab('bills');
      showToast(
        lang === 'hi'
          ? `सेव्ड बिल: ${partyName} • ₹${intent.amount}`
          : `Saved Bill: ${partyName} • ₹${intent.amount}`
      );
    }
  };

  // Restore Entire DB
  const handleRestoreData = (data: {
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
  }) => {
    triggerHaptic();
    if (data.shop) setShop(data.shop);
    if (Array.isArray(data.bills)) setBills(data.bills);
    if (Array.isArray(data.customers)) setCustomers(data.customers);
    if (Array.isArray(data.transactions)) setTransactions(data.transactions);
    if (Array.isArray(data.catalog)) setCatalog(data.catalog);
    if (Array.isArray(data.suppliers)) setSuppliers(data.suppliers);
    if (Array.isArray(data.supplierTxs)) setSupplierTxs(data.supplierTxs);
    if (Array.isArray(data.cashbook)) setCashbook(data.cashbook);
    if (Array.isArray(data.staff)) setStaff(data.staff);
    if (Array.isArray(data.expenses)) setExpenses(data.expenses);
    showToast(lang === 'hi' ? 'डेटा सफलतापूर्वक रिस्टोर हुआ!' : 'Backup restored successfully!');
  };

  const handleClearAllData = () => {
    triggerHaptic();
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.LANG && k !== STORAGE_KEYS.SCENE && k !== STORAGE_KEYS.HAPTIC) {
        localStorage.removeItem(k);
      }
    });
    localStorage.removeItem('rr_support_tickets_v1');
    setShop({
      shopName: '',
      ownerName: '',
      phone: '',
      address: '',
      gstin: '',
      upiId: '',
      invoicePrefix: '',
      termsAndConditions: '',
    });
    setBills([]);
    setCustomers([]);
    setTransactions([]);
    setCatalog([]);
    setSuppliers([]);
    setSupplierTxs([]);
    setCashbook([]);
    setStaff([]);
    setExpenses([]);
    setLastBackupAt(null);
    showToast(lang === 'hi' ? 'सभी स्थानीय रिकॉर्ड साफ़ किए गए' : 'All local records cleared');
  };

  return (
    <div className="relative w-full min-h-screen bg-[#000000] text-zinc-100 overflow-x-hidden">
      {/* 0. Cold-Launch Opening Splash Screen (1500ms display + 300ms smooth fade) */}
      <SplashScreen />

      {/* 1. Fixed Full-Screen 3D Canvas — cleanly unmounted/remounted via key on scene switch */}
      <Scene3DCanvas key={sceneMode} sceneMode={sceneMode} />

      {/* 2. Sticky Header with Rotating 3D Gold/Purple RR Badge, Emerald Dot, Bilingual Pill & Silent Orb */}
      <StickyHeader
        theme={theme}
        sceneMode={sceneMode}
        lang={lang}
        onToggleThemeAndScene={handleToggleThemeAndScene}
        onToggleLanguage={handleToggleLanguage}
        onOpenHub={handleOpenHub}
        activeToast={toastMessage}
      />

      {/* Full-Viewport Responsive Main Content Area (safe clearance above floating bottom nav) */}
      <main
        className="relative z-10 w-full max-w-3xl mx-auto px-3 pt-2"
        style={{ paddingBottom: 'calc(76px + env(safe-area-inset-bottom))' }}
      >
        {isDailyBackupDue(
          bills.length > 0 ||
            customers.length > 0 ||
            transactions.length > 0 ||
            expenses.length > 0 ||
            catalog.length > 0,
          lastBackupAt
        ) &&
          !backupDismissed && (
            <DailyBackupBanner
              lang={lang}
              onExportCsv={handleQuickExportCsv}
              onExportJson={handleQuickExportJson}
              onDismiss={() => setBackupDismissed(true)}
            />
          )}

        <div key={activeTab} className="animate-tab-switch">
          {activeTab === 'bills' && (
            <BillsTab
              bills={bills}
              customers={customers}
              catalog={catalog}
              shop={shop}
              lang={lang}
              pendingSkuInsert={pendingSkuInsert}
              onClearPendingSku={() => setPendingSkuInsert(null)}
              onAddCatalogItem={handleAddCatalogItem}
              onSaveBill={handleSaveBill}
              onDeleteBill={handleDeleteBill}
              onOpenQR={(amount, invoiceNo) =>
                setQrModal({ isOpen: true, amount, invoiceNo })
              }
              onOpenPrint={(bill) => setPrintModal({ isOpen: true, bill })}
            />
          )}

          {activeTab === 'khata' && (
            <KhataTab
              customers={customers}
              transactions={transactions}
              suppliers={suppliers}
              supplierTxs={supplierTxs}
              cashbook={cashbook}
              bills={bills}
              expenses={expenses}
              shop={shop}
              lang={lang}
              onAddCustomer={handleAddCustomer}
              onUpdateCustomerPhoto={handleUpdateCustomerPhoto}
              onUpdateCustomerDueDate={handleUpdateCustomerDueDate}
              onUpdateCustomerMeta={handleUpdateCustomerMeta}
              onAddTransaction={handleAddKhataTransaction}
              onDeleteCustomer={handleDeleteCustomer}
              onDeleteTransaction={handleDeleteTransaction}
              onAddSupplier={handleAddSupplier}
              onAddSupplierTx={handleAddSupplierTx}
              onDeleteSupplier={handleDeleteSupplier}
              onAddCashbookEntry={handleAddCashbookEntry}
              onDeleteCashbookEntry={handleDeleteCashbookEntry}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onBackupExported={markBackupExported}
            />
          )}

          {activeTab === 'tools' && (
            <ToolsTab
              bills={bills}
              transactions={transactions}
              cashbook={cashbook}
              catalog={catalog}
              staff={staff}
              expenses={expenses}
              shop={shop}
              lang={lang}
              onOpenVoice={() => setIsVoiceOpen(true)}
              onAddCatalogItem={handleAddCatalogItem}
              onUpdateCatalogStock={handleUpdateCatalogStock}
              onDeleteCatalogItem={handleDeleteCatalogItem}
              onInsertSkuToBill={handleInsertSkuToBill}
              onAddStaff={handleAddStaff}
              onMarkAttendance={handleMarkAttendance}
              onAddKharchi={handleAddKharchi}
              onDeleteStaff={handleDeleteStaff}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              shop={shop}
              bills={bills}
              customers={customers}
              transactions={transactions}
              catalog={catalog}
              suppliers={suppliers}
              supplierTxs={supplierTxs}
              cashbook={cashbook}
              staff={staff}
              expenses={expenses}
              lang={lang}
              hapticEnabled={hapticEnabled}
              onUpdateShop={(newShop) => {
                setShop(newShop);
                showToast(lang === 'hi' ? 'दुकान प्रोफ़ाइल सुरक्षित' : 'Shop profile updated');
              }}
              onToggleHaptic={() => setHapticEnabled(!hapticEnabled)}
              onToggleLanguage={handleToggleLanguage}
              onBackupExported={markBackupExported}
              onRestoreData={handleRestoreData}
              onClearAllData={handleClearAllData}
            />
          )}
        </div>
      </main>

      {/* 3. Bottom 4-Tab Navigation & Floating Mic Button */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={(tab) => {
          triggerHaptic();
          setActiveTab(tab);
          if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        lang={lang}
        onOpenVoice={() => setIsVoiceOpen(true)}
      />

      {/* Modals */}
      <TechLabsHubSheet
        isOpen={isHubOpen}
        onClose={() => setIsHubOpen(false)}
        lang={lang}
      />

      <VoiceAssistantModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        lang={lang}
        onApplyIntent={handleApplyVoiceIntent}
      />

      <UPIQRModal
        isOpen={qrModal.isOpen}
        onClose={() => setQrModal({ isOpen: false, amount: 0, invoiceNo: '' })}
        upiId={shop.upiId}
        shopName={shop.shopName}
        amount={qrModal.amount}
        invoiceNo={qrModal.invoiceNo}
        lang={lang}
      />

      <PrintableReceiptModal
        isOpen={printModal.isOpen}
        onClose={() => setPrintModal({ isOpen: false, bill: null })}
        bill={printModal.bill}
        shop={shop}
        lang={lang}
      />
    </div>
  );
}
