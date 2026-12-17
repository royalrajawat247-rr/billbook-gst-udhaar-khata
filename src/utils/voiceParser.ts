import { PaymentStatus, VoiceParsedIntent } from '../types';

export function parseVoiceTranscript(rawText: string): VoiceParsedIntent {
  const text = (rawText || '').trim().toLowerCase();
  if (!text) {
    return {
      rawTranscript: rawText,
      confidence: 0,
      intent: 'UNKNOWN',
    };
  }

  // Extract amount: look for numeric digits like 500, 1200, 45.50 or numbers after rs/rupees/₹/inr
  const amountMatch = text.match(/(?:rs\.?|inr|₹|rupees|rupaye)?\s*([0-9]+(?:\.[0-9]{1,2})?)/i);
  let amount: number | undefined = undefined;
  if (amountMatch && amountMatch[1]) {
    const parsedNum = parseFloat(amountMatch[1]);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      amount = parsedNum;
    }
  }

  // Check for Payment Mode keywords (Cash, UPI, or Credit)
  let explicitMode: PaymentStatus | null = null;
  if (/upi|online|gpay|phonepe|paytm|यूपीआई/i.test(text)) {
    explicitMode = 'UPI';
  } else if (/cash|rokad|nagad|कैश|नकद|रोकड़/i.test(text)) {
    explicitMode = 'Cash';
  } else if (/credit|udhaar|udhar|baki|उधार|बाकी/i.test(text)) {
    explicitMode = 'Credit';
  }

  // Check for Bill intent
  const isBill = /bill|invoice|raseed|parcha|challan|बिल|रसीद|पर्चा/i.test(text);

  // Check for Khata: "You Gave" (Udhaar diya / Diye / Debited / Gave)
  const isYouGave = /udhaar|udhar|diye|diya|de diya|gave|lent|given|debit|उधार|दिए|दिया/i.test(text);

  // Check for Khata: "You Got" (Mile / Aaye / Jamaye / Received / Got / Paid)
  const isYouGot = /mile|mila|jama|aaye|received|got|paid|vasool|मिले|मिला|जमा|आए|आये|वसूल/i.test(text);

  // Extract customer/party name
  let customerName: string | undefined = undefined;

  const koMatch = text.match(/([a-zA-Z\u0900-\u097F]+)\s+(?:ko|se|ne|को|से|ने)\b/i);
  if (koMatch && koMatch[1]) {
    const candidate = koMatch[1].trim();
    if (!/bill|invoice|udhar|udhaar|cash|upi|credit|paid|बिल|उधार|कैश/i.test(candidate)) {
      customerName = capitalize(candidate);
    }
  }

  if (!customerName) {
    const toForMatch = text.match(/(?:to|for|from|customer|party)\s+([a-zA-Z\u0900-\u097F]+)/i);
    if (toForMatch && toForMatch[1]) {
      const candidate = toForMatch[1].trim();
      if (!/bill|invoice|udhar|udhaar|cash|upi|credit|paid|बिल|उधार|कैश/i.test(candidate)) {
        customerName = capitalize(candidate);
      }
    }
  }

  if (!customerName) {
    const paidByMatch = text.match(/([a-zA-Z\u0900-\u097F]+)\s+(?:paid|gave|lent|received|got)\b/i);
    if (paidByMatch && paidByMatch[1]) {
      const candidate = paidByMatch[1].trim();
      if (!/bill|invoice|udhar|udhaar|cash|upi|credit|you|i|बिल|उधार|कैश/i.test(candidate)) {
        customerName = capitalize(candidate);
      }
    }
  }

  if (isBill) {
    return {
      rawTranscript: rawText,
      confidence: 0.9,
      intent: 'NEW_BILL',
      amount,
      customerName,
      paymentStatus: explicitMode || 'Cash',
      notes: `Voice created bill: "${rawText}"`,
    };
  }

  if (isYouGave && !isYouGot) {
    return {
      rawTranscript: rawText,
      confidence: 0.92,
      intent: 'KHATA_YOU_GAVE',
      customerName: customerName || 'Customer',
      amount,
      paymentStatus: explicitMode === 'UPI' || explicitMode === 'Cash' ? explicitMode : 'Credit',
      notes: 'Udhaar diya (Voice Entry)',
    };
  }

  if (isYouGot) {
    return {
      rawTranscript: rawText,
      confidence: 0.92,
      intent: 'KHATA_YOU_GOT',
      customerName: customerName || 'Customer',
      amount,
      paymentStatus: explicitMode || 'Cash',
      notes: 'Jama / Vasool hua (Voice Entry)',
    };
  }

  // Fallback: If amount and name exist but no explicit keyword
  if (amount && customerName) {
    return {
      rawTranscript: rawText,
      confidence: 0.7,
      intent: 'KHATA_YOU_GAVE',
      customerName,
      amount,
      paymentStatus: explicitMode || 'Credit',
      notes: 'Quick Voice Entry',
    };
  }

  // Fallback if only amount
  if (amount) {
    return {
      rawTranscript: rawText,
      confidence: 0.65,
      intent: 'NEW_BILL',
      amount,
      paymentStatus: explicitMode || 'Cash',
      notes: 'Quick Bill',
    };
  }

  return {
    rawTranscript: rawText,
    confidence: 0.2,
    intent: 'UNKNOWN',
  };
}

function capitalize(s: string): string {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
