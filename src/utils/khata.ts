import { Customer, KhataTransaction, Language, ShopProfile } from '../types';
import { buildUPIPayUrl, formatINR } from './billing';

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
