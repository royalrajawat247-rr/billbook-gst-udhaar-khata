import { Customer, KhataTransaction, Language, ShopProfile } from '../types';
import { buildUPIPayUrl, formatINR } from './billing';
import { getDueStatus } from './businessTools';

export function calculateCustomerBalance(transactions: KhataTransaction[]): number {
  return transactions.reduce((acc, tx) => {
    if (tx.type === 'YOU_GAVE') {
      return acc + (tx.amount || 0); // Customer owes us more
    } else {
      return acc - (tx.amount || 0); // Customer paid us
    }
  }, 0);
}

export function calculateKhataSummary(customers: Customer[]): {
  totalReceivable: number; // You will get (positive balance)
  totalPayable: number;    // You will give (negative balance, e.g. customer advance)
  netBalance: number;
  customersWithUdhaar: number;
} {
  let totalReceivable = 0;
  let totalPayable = 0;
  let customersWithUdhaar = 0;

  for (const c of customers) {
    if (c.runningBalance > 0) {
      totalReceivable += c.runningBalance;
      customersWithUdhaar++;
    } else if (c.runningBalance < 0) {
      totalPayable += Math.abs(c.runningBalance);
    }
  }

  return {
    totalReceivable: Math.round(totalReceivable * 100) / 100,
    totalPayable: Math.round(totalPayable * 100) / 100,
    netBalance: Math.round((totalReceivable - totalPayable) * 100) / 100,
    customersWithUdhaar,
  };
}

export function buildKhataReminderMessage(
  customerName: string,
  balance: number,
  shop: ShopProfile,
  lang: Language = 'en'
): string {
  const isHi = lang === 'hi';
  const shopName = shop.shopName ? `*${shop.shopName}*` : '*RR Tech Labs Store*';
  const absBalance = formatINR(Math.abs(balance));

  if (balance <= 0) {
    return isHi
      ? `नमस्ते ${customerName} जी, ${shopName} पर आपका कोई बकाया नहीं है। आपका बहुत-बहुत धन्यवाद!`
      : `Dear ${customerName}, your account with ${shopName} is all settled. Thank you!`;
  }

  const upiLink = shop.upiId
    ? buildUPIPayUrl(shop.upiId, shop.shopName || 'Shop', balance, 'Udhaar Settlement')
    : '';

  if (isHi) {
    let msg = `नमस्ते ${customerName} जी, 🙏\n${shopName} से यह आपके खाते की बकाया राशि की एक विनम्र सूचना है।\n\n📌 आपकी कुल बकाया राशि (Pending Due): *${absBalance}*`;
    if (shop.upiId) {
      msg += `\n\n📲 आप सीधे UPI द्वारा भुगतान कर सकते हैं:\nUPI ID: *${shop.upiId}*\nपेमेंट लिंक: ${upiLink}`;
    }
    msg += `\n\nकृपया सुविधानुसार जल्द भुगतान करें। सहयोग के लिए धन्यवाद! 💐`;
    return msg;
  } else {
    let msg = `Dear ${customerName}, 🙏\nThis is a polite reminder from ${shopName} regarding your pending balance.\n\n📌 Total Pending Balance: *${absBalance}*`;
    if (shop.upiId) {
      msg += `\n\n📲 You can easily pay online via UPI:\nUPI ID: *${shop.upiId}*\nPayment Link: ${upiLink}`;
    }
    msg += `\n\nKindly clear this at your earliest convenience. Thank you for your continued trust! 💐`;
    return msg;
  }
}

/**
 * Builds clean, concise SMS reminder message suitable for cellular phone messaging
 */
export function buildKhataSmsReminderMessage(
  customerName: string,
  balance: number,
  shop: ShopProfile,
  lang: Language = 'en'
): string {
  const isHi = lang === 'hi';
  const shopName = shop.shopName ? shop.shopName.replace(/\*/g, '') : 'BillBook Store';
  const absBalance = formatINR(Math.abs(balance));

  if (balance <= 0) {
    return isHi
      ? `नमस्ते ${customerName} जी, ${shopName} पर आपका कोई बकाया नहीं है। खाता बराबर है। धन्यवाद!`
      : `Dear ${customerName}, your account with ${shopName} is all settled. Thank you!`;
  }

  const upiLink = shop.upiId
    ? buildUPIPayUrl(shop.upiId, shop.shopName || 'Shop', balance, 'Udhaar Settlement')
    : '';

  if (isHi) {
    let msg = `नमस्ते ${customerName} जी, ${shopName} से सूचना: आपकी कुल बकाया राशि (Pending Udhaar) ${absBalance} है।`;
    if (shop.upiId) {
      msg += ` UPI ID: ${shop.upiId} (पेमेंट लिंक: ${upiLink})`;
    }
    msg += ` कृपया जल्द भुगतान करें। धन्यवाद!`;
    return msg;
  } else {
    let msg = `Dear ${customerName}, polite payment reminder from ${shopName}: Your pending balance is ${absBalance}.`;
    if (shop.upiId) {
      msg += ` Pay via UPI: ${shop.upiId} (Link: ${upiLink})`;
    }
    msg += ` Kindly clear at your earliest convenience. Thank you!`;
    return msg;
  }
}

/**
 * Generates an sms: URI scheme with recipient and pre-filled collection message
 */
export function getKhataSmsUrl(
  phone: string,
  customerName: string,
  balance: number,
  shop: ShopProfile,
  lang: Language = 'en'
): string {
  const message = buildKhataSmsReminderMessage(customerName, balance, shop, lang);
  const cleanPhone = (phone || '').replace(/\D/g, '');
  const recipient = cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone;
  const encodedBody = encodeURIComponent(message);
  return recipient ? `sms:${recipient}?body=${encodedBody}` : `sms:?body=${encodedBody}`;
}

/**
 * Copies the pre-formatted SMS reminder text to clipboard
 */
export async function copyKhataSmsReminderToClipboard(
  customerName: string,
  balance: number,
  shop: ShopProfile,
  lang: Language = 'en'
): Promise<boolean> {
  const message = buildKhataSmsReminderMessage(customerName, balance, shop, lang);
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(message);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export const CUSTOMER_BUSINESS_TYPES = [
  'Retail / Kirana',
  'Wholesale / Thok',
  'Contractor',
  'Distributor',
  'Service',
  'Regular',
] as const;

export const PRESET_CUSTOMER_TAGS = [
  'VIP',
  'Monthly Bill',
  'Cash Only',
  'High Volume',
  'Priority',
] as const;

export function parseCustomerTags(raw: string): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= 8) break;
  }
  return result;
}

export function extractCustomerFilterOptions(customers: Customer[]): {
  businessTypes: string[];
  locations: string[];
  tags: string[];
} {
  const typeSet = new Set<string>();
  const locSet = new Set<string>();
  const tagSet = new Set<string>();

  for (const c of customers) {
    if (c.businessType?.trim()) typeSet.add(c.businessType.trim());
    if (c.location?.trim()) locSet.add(c.location.trim());
    for (const tag of c.tags || []) {
      if (tag.trim()) tagSet.add(tag.trim());
    }
  }

  return {
    businessTypes: Array.from(typeSet).sort((a, b) => a.localeCompare(b)),
    locations: Array.from(locSet).sort((a, b) => a.localeCompare(b)),
    tags: Array.from(tagSet).sort((a, b) => a.localeCompare(b)),
  };
}

export function filterKhataCustomers(
  customers: Customer[],
  options: {
    searchQuery?: string;
    balanceFilter?: 'ALL' | 'RECEIVABLE' | 'OVERDUE' | 'PAYABLE' | 'SETTLED';
    businessTypeFilter?: string;
    locationFilter?: string;
    tagFilter?: string;
    todayDate?: string;
  }
): Customer[] {
  const q = (options.searchQuery || '').trim().toLowerCase();
  const balanceFilter = options.balanceFilter || 'ALL';
  const businessTypeFilter = (options.businessTypeFilter || 'ALL').trim();
  const locationFilter = (options.locationFilter || 'ALL').trim();
  const tagFilter = (options.tagFilter || 'ALL').trim();
  const todayDate = options.todayDate || new Date().toISOString().split('T')[0];

  return customers.filter((c) => {
    if (q) {
      const matchesName = c.name.toLowerCase().includes(q);
      const matchesPhone = (c.phone || '').includes(q);
      const matchesType = (c.businessType || '').toLowerCase().includes(q);
      const matchesLoc = (c.location || '').toLowerCase().includes(q);
      const matchesTag = (c.tags || []).some((t) => t.toLowerCase().includes(q));
      if (!matchesName && !matchesPhone && !matchesType && !matchesLoc && !matchesTag) {
        return false;
      }
    }

    if (balanceFilter === 'RECEIVABLE' && c.runningBalance <= 0) return false;
    if (balanceFilter === 'OVERDUE' && getDueStatus(c.dueDate, c.runningBalance, todayDate) !== 'OVERDUE') {
      return false;
    }
    if (balanceFilter === 'PAYABLE' && c.runningBalance >= 0) return false;
    if (balanceFilter === 'SETTLED' && c.runningBalance !== 0) return false;

    if (businessTypeFilter !== 'ALL') {
      if ((c.businessType || '').trim().toLowerCase() !== businessTypeFilter.toLowerCase()) {
        return false;
      }
    }

    if (locationFilter !== 'ALL') {
      if ((c.location || '').trim().toLowerCase() !== locationFilter.toLowerCase()) {
        return false;
      }
    }

    if (tagFilter !== 'ALL') {
      const hasTag = (c.tags || []).some(
        (t) => t.trim().toLowerCase() === tagFilter.toLowerCase()
      );
      if (!hasTag) return false;
    }

    return true;
  });
}

export const DEFAULT_OVERDUE_CREDIT_THRESHOLD = 2000;

export function resolveOverdueCreditThreshold(threshold?: number): number {
  if (typeof threshold === 'number' && Number.isFinite(threshold) && threshold >= 0) {
    return Math.round(threshold * 100) / 100;
  }
  return DEFAULT_OVERDUE_CREDIT_THRESHOLD;
}

export function evaluateCustomerCreditBadge(
  customer: Pick<Customer, 'runningBalance' | 'dueDate'>,
  threshold?: number,
  todayDate: string = new Date().toISOString().split('T')[0]
): {
  isReceivable: boolean;
  exceedsThreshold: boolean;
  isOverdueDate: boolean;
  dueStatus: 'DUE_TODAY' | 'OVERDUE' | 'UPCOMING' | 'NONE';
  shouldPulse: boolean;
  threshold: number;
} {
  const effectiveThreshold = resolveOverdueCreditThreshold(threshold);
  const balance = customer.runningBalance || 0;
  const isReceivable = balance > 0;
  const exceedsThreshold = isReceivable && balance > effectiveThreshold;
  const dueStatus = getDueStatus(customer.dueDate, balance, todayDate);
  const isOverdueDate = dueStatus === 'OVERDUE';
  const hasFutureOrTodayDue = dueStatus === 'DUE_TODAY' || dueStatus === 'UPCOMING';
  const shouldPulse = exceedsThreshold && !hasFutureOrTodayDue;

  return {
    isReceivable,
    exceedsThreshold,
    isOverdueDate,
    dueStatus,
    shouldPulse,
    threshold: effectiveThreshold,
  };
}

