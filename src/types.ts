/**
 * Core types for RR Bill & Udhaar Khata • by RR Tech Labs
 */

export interface ShopProfile {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  gstin: string;
  upiId: string;
  invoicePrefix?: string;
  termsAndConditions?: string;
  overdueCreditThreshold?: number;
}

export interface BillItem {
  id: string;
  name: string;
  unit?: string;
  qty: number;
  rate: number;
  discountPercent: number;
  amount: number;
}

export type PaymentStatus = 'Paid' | 'Cash' | 'UPI' | 'Split' | 'Credit';
export type TaxType = 'NONE' | 'GST' | 'IGST';

export interface Bill {
  id: string;
  invoiceNumber: string;
  date: string; // ISO string or YYYY-MM-DD
  customerName: string;
  customerPhone: string;
  items: BillItem[];
  subtotal: number;
  discountTotal: number;
  taxType: TaxType;
  taxRate: number; // e.g. 0, 5, 12, 18, 28
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  cashAmount?: number;
  upiAmount?: number;
  paidAmount?: number;
  dueDate?: string;
  notes?: string;
  createdAt: number;
}

export type KhataTransactionType = 'YOU_GAVE' | 'YOU_GOT'; // YOU_GAVE = Customer owes you (+balance), YOU_GOT = Customer paid you (-balance)

export interface KhataTransaction {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  type: KhataTransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  time?: string;
  description: string;
  billId?: string;
  createdAt: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  businessType?: string;
  location?: string;
  tags?: string[];
  photoDataUrl?: string; // Compressed base64 JPEG profile photo stored locally
  dueDate?: string; // YYYY-MM-DD promise/collection date
  runningBalance: number; // >0 means customer owes you (Udhaar given), <0 means advance from customer
  lastTransactionAt: number;
  createdAt: number;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  category?: string;
  runningBalance: number; // >0 means you owe supplier (Thok payable)
  lastTransactionAt: number;
  createdAt: number;
}

export type SupplierTransactionType = 'YOU_BOUGHT' | 'YOU_PAID';

export interface SupplierTransaction {
  id: string;
  supplierId: string;
  supplierName: string;
  type: SupplierTransactionType;
  amount: number;
  date: string;
  description: string;
  createdAt: number;
}

export interface CashbookEntry {
  id: string;
  type: 'IN' | 'OUT';
  amount: number;
  category: string;
  note: string;
  date: string;
  createdAt: number;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  dailyWage: number;
  attendance: Record<string, 'P' | 'H' | 'A'>; // YYYY-MM-DD -> Present | Half-Day | Absent
  kharchiTotal: number;
  kharchiLog: Array<{ id: string; amount: number; note: string; date: string }>;
  createdAt: number;
}

export type ExpenseCategory =
  | 'Rent'
  | 'Electricity'
  | 'Stock Purchase'
  | 'Staff'
  | 'Other'
  | 'Stock'
  | 'Fuel'
  | 'Misc';

export interface ExpenseEntry {
  id: string;
  category: ExpenseCategory;
  amount: number;
  note: string;
  date: string;
  createdAt: number;
}

export type SceneMode = 1 | 2 | 3; // 1: Cosmic Galaxy, 2: Falling Emerald & Gold Leaves, 3: Rotating Square Cyber Grid
export type AppTheme = 'dark' | 'light';
export type Language = 'en' | 'hi';

export interface CatalogItem {
  id: string;
  name: string;
  unit: string;
  rate: number;
  gstRate: number;
  stockQty: number;
  minThreshold: number;
}

export interface VoiceParsedIntent {
  rawTranscript: string;
  confidence: number;
  intent: 'KHATA_YOU_GAVE' | 'KHATA_YOU_GOT' | 'NEW_BILL' | 'UNKNOWN';
  customerName?: string;
  amount?: number;
  paymentStatus?: PaymentStatus;
  notes?: string;
}
