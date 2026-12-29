import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBillSummary, calculateItemAmount, generateInvoiceNumber, buildUPIPayUrl, buildWhatsAppBillMessage, getWhatsAppShareUrl } from './billing';
import {
  calculateCustomerBalance,
  calculateKhataSummary,
  buildKhataReminderMessage,
  buildKhataSmsReminderMessage,
  getKhataSmsUrl,
  parseCustomerTags,
  extractCustomerFilterOptions,
  filterKhataCustomers,
  DEFAULT_OVERDUE_CREDIT_THRESHOLD,
  resolveOverdueCreditThreshold,
  evaluateCustomerCreditBadge,
} from './khata';
import { parseVoiceTranscript } from './voiceParser';
import { computeAnalytics } from './analytics';
import {
  BACKUP_REMINDER_INTERVAL_MS,
  buildLedgerCsv,
  calculateComboComparison,
  calculateLooseWeightPrice,
  calculateMarginMarkup,
  calculateSplitPayment,
  calculateVyajOrEmi,
  computeNetProfitSummary,
  computeTodayGallaSummary,
  deductInventoryForBill,
  filterCatalogSuggestions,
  getDueStatus,
  isDailyBackupDue,
  normalizeExpenseCategory,
} from './businessTools';
import { Bill, BillItem, CashbookEntry, CatalogItem, Customer, ExpenseEntry, KhataTransaction } from '../types';
import { getCustomerInitials, isValidPhotoDataUrl } from './photoUtils';
import {
  buildMonthlyGstCsv,
  computeMonthlyGstSummary,
  computeTaxComponentComparison,
  getAvailableGstMonths,
} from './gstReport';
import {
  SUPPORT_EMAIL,
  URL_DIGITAL_SEVA,
  URL_INSTAGRAM,
  URL_JOBREADY,
  URL_PUREPDF,
  URL_ROYAL_VAULT,
  URL_RR_WEBSITE,
  URL_STYLISH_FONTS,
  URL_TELEGRAM,
  URL_WHATSAPP_CHANNEL,
} from '../constants/ecosystem';
import { buildBillPdfBlob, buildBillPdfBytes } from './billPdf';
import { computeTiltAngles } from './tilt3d';

test('Billing: calculates item amount with discount correctly', () => {
  const itemTotal = calculateItemAmount(2, 500, 10); // 2 * 500 = 1000 - 10% = 900
  assert.equal(itemTotal, 900);
});

test('Billing: calculates GST 18% (CGST 9% + SGST 9%) correctly', () => {
  const items: BillItem[] = [
    { id: '1', name: 'Item A', qty: 2, rate: 500, discountPercent: 0, amount: 1000 },
  ];
  const summary = calculateBillSummary(items, 'GST', 18);
  assert.equal(summary.subtotal, 1000);
  assert.equal(summary.taxableAmount, 1000);
  assert.equal(summary.cgst, 90);
  assert.equal(summary.sgst, 90);
  assert.equal(summary.igst, 0);
  assert.equal(summary.totalAmount, 1180);
});

test('Billing: calculates IGST 12% correctly', () => {
  const items: BillItem[] = [
    { id: '1', name: 'Item B', qty: 1, rate: 1000, discountPercent: 0, amount: 1000 },
  ];
  const summary = calculateBillSummary(items, 'IGST', 12);
  assert.equal(summary.igst, 120);
  assert.equal(summary.totalAmount, 1120);
});

test('Billing: generates invoice number with default INV or custom prefix and UPI pay URL', () => {
  const inv = generateInvoiceNumber(4);
  assert.match(inv, /^INV-202[0-9]-005$/);

  const customInv = generateInvoiceNumber(4, 'BB-');
  assert.equal(customInv, 'BB-005');

  const upi = buildUPIPayUrl('merchant@okhdfcbank', 'Test Store', 500, 'INV-2026-001');
  assert.match(upi, /^upi:\/\/pay\?/);
  assert.ok(upi.includes('pa=merchant%40okhdfcbank'));
  assert.ok(upi.includes('am=500.00'));
});

test('Billing: builds WhatsApp bill message with partial paid & balance due details', () => {
  const bill: Bill = {
    id: 'b-partial',
    invoiceNumber: 'SHOP-2026-001',
    date: '2026-12-16',
    dueDate: '2026-12-25',
    customerName: 'Suresh',
    customerPhone: '9876543210',
    items: [{ id: '1', name: 'Atta', qty: 1, rate: 500, discountPercent: 0, amount: 500 }],
    subtotal: 500,
    discountTotal: 0,
    taxType: 'NONE',
    taxRate: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    totalAmount: 500,
    paidAmount: 200,
    paymentStatus: 'Credit',
    createdAt: 1,
  };
  const shop = { shopName: 'Shree Kirana', ownerName: 'Raj', phone: '9876543210', address: 'Jaipur', gstin: '08ABCDE1234F1Z5', upiId: 'shree@upi', invoicePrefix: 'SHOP-2026-' };
  const msg = buildWhatsAppBillMessage(bill, shop, 'en');
  assert.ok(msg.includes('SHOP-2026-001'));
  assert.ok(msg.includes('GSTIN: 08ABCDE1234F1Z5'));
  assert.ok(msg.includes('Paid Now:'));
  assert.ok(msg.includes('Balance Due:'));
  assert.ok(msg.includes('Due Date: *2026-12-25*'));
  assert.ok(msg.includes('am=300.00'));
  assert.ok(msg.includes('──────────────────────────'));

  const shareUrl = getWhatsAppShareUrl(bill, shop, 'en');
  assert.match(shareUrl, /^https:\/\/api\.whatsapp\.com\/send\?phone=919876543210&text=/);
});

test('Khata: calculates customer balance and dashboard', () => {
  const transactions: KhataTransaction[] = [
    { id: '1', customerId: 'c1', customerName: 'Ravi', customerPhone: '9999999999', type: 'YOU_GAVE', amount: 1000, date: '2026-12-16', description: 'Grocery', createdAt: 1 },
    { id: '2', customerId: 'c1', customerName: 'Ravi', customerPhone: '9999999999', type: 'YOU_GOT', amount: 300, date: '2026-12-16', description: 'Cash paid', createdAt: 2 },
  ];

  const bal = calculateCustomerBalance(transactions);
  assert.equal(bal, 700); // 1000 - 300 = 700 customer owes

  const customers: Customer[] = [
    { id: 'c1', name: 'Ravi', phone: '9999999999', runningBalance: 700, lastTransactionAt: 2, createdAt: 1 },
    { id: 'c2', name: 'Amit', phone: '8888888888', runningBalance: -200, lastTransactionAt: 3, createdAt: 1 },
  ];

  const summary = calculateKhataSummary(customers);
  assert.equal(summary.totalReceivable, 700);
  assert.equal(summary.totalPayable, 200);
  assert.equal(summary.netBalance, 500);
});

test('Khata: formats WhatsApp reminder polite text in Hindi & English', () => {
  const shop = { shopName: 'RR Mart', ownerName: 'Raj', phone: '9876543210', address: 'Jaipur', gstin: '', upiId: 'rrmart@upi' };
  const reminderHi = buildKhataReminderMessage('Ravi', 700, shop, 'hi');
  assert.ok(reminderHi.includes('नमस्ते Ravi'));
  assert.ok(reminderHi.includes('बकाया राशि'));

  const reminderEn = buildKhataReminderMessage('Ravi', 700, shop, 'en');
  assert.ok(reminderEn.includes('Dear Ravi'));
  assert.ok(reminderEn.includes('reminder'));
});

test('Khata: formats pre-formatted SMS payment reminder and sms: URI in Hindi & English', () => {
  const shop = { shopName: 'RR Mart', ownerName: 'Raj', phone: '9876543210', address: 'Jaipur', gstin: '', upiId: 'rrmart@upi' };
  const smsHi = buildKhataSmsReminderMessage('Ravi', 850, shop, 'hi');
  assert.ok(smsHi.includes('नमस्ते Ravi'));
  assert.ok(smsHi.includes('RR Mart'));
  assert.ok(smsHi.includes('Pending Udhaar'));
  assert.ok(smsHi.includes('rrmart@upi'));

  const smsEn = buildKhataSmsReminderMessage('Ravi', 850, shop, 'en');
  assert.ok(smsEn.includes('Dear Ravi'));
  assert.ok(smsEn.includes('polite payment reminder'));
  assert.ok(smsEn.includes('rrmart@upi'));

  const smsUrl = getKhataSmsUrl('9876543210', 'Ravi', 850, shop, 'en');
  assert.match(smsUrl, /^sms:\+919876543210\?body=/);

  const settledSms = buildKhataSmsReminderMessage('Ravi', 0, shop, 'en');
  assert.ok(settledSms.includes('all settled'));
});

test('Voice Parser: parses Hinglish udhaar, payment received, cash bill, and UPI bill to customer', () => {
  const res1 = parseVoiceTranscript('Rahul ko 500 udhaar diye');
  assert.equal(res1.intent, 'KHATA_YOU_GAVE');
  assert.equal(res1.customerName, 'Rahul');
  assert.equal(res1.amount, 500);

  const res2 = parseVoiceTranscript('Pooja se 300 mile');
  assert.equal(res2.intent, 'KHATA_YOU_GOT');
  assert.equal(res2.customerName, 'Pooja');
  assert.equal(res2.amount, 300);

  const res3 = parseVoiceTranscript('Bill 1200 cash');
  assert.equal(res3.intent, 'NEW_BILL');
  assert.equal(res3.amount, 1200);
  assert.equal(res3.paymentStatus, 'Cash');

  const res4 = parseVoiceTranscript('Bill 450 UPI to Amit');
  assert.equal(res4.intent, 'NEW_BILL');
  assert.equal(res4.amount, 450);
  assert.equal(res4.paymentStatus, 'UPI');
  assert.equal(res4.customerName, 'Amit');

  const res5 = parseVoiceTranscript('Pooja paid 300');
  assert.equal(res5.intent, 'KHATA_YOU_GOT');
  assert.equal(res5.amount, 300);
  assert.equal(res5.customerName, 'Pooja');
  assert.equal(res5.paymentStatus, 'Cash');

  const res6 = parseVoiceTranscript('राहुल को 500 उधार दिए');
  assert.equal(res6.intent, 'KHATA_YOU_GAVE');
  assert.equal(res6.amount, 500);
  assert.equal(res6.paymentStatus, 'Credit');
});

test('Analytics: aggregates weekly and monthly totals including credit partial payments correctly', () => {
  const today = new Date().toISOString().split('T')[0];
  const bills: Bill[] = [
    { id: 'b1', invoiceNumber: 'INV-1', date: today, customerName: 'C1', customerPhone: '', items: [], subtotal: 1000, discountTotal: 0, taxType: 'NONE', taxRate: 0, cgst: 0, sgst: 0, igst: 0, totalAmount: 1000, paymentStatus: 'Cash', createdAt: 1 },
    { id: 'b2', invoiceNumber: 'INV-2', date: today, customerName: 'C2', customerPhone: '', items: [], subtotal: 500, discountTotal: 0, taxType: 'NONE', taxRate: 0, cgst: 0, sgst: 0, igst: 0, totalAmount: 500, paidAmount: 200, paymentStatus: 'Credit', createdAt: 2 },
  ];
  const txs: KhataTransaction[] = [
    { id: 't1', customerId: 'c1', customerName: 'C1', customerPhone: '', type: 'YOU_GAVE', amount: 200, date: today, description: '', createdAt: 3 },
  ];

  const stats = computeAnalytics(bills, txs, 'week');
  assert.equal(stats.totalSales, 1500);
  assert.equal(stats.totalCreditGiven, 500); // 300 unpaid from b2 + 200 YOU_GAVE
  assert.equal(stats.totalCashReceived, 1200); // 1000 from b1 + 200 partial paid from b2
});

test('Inventory: deducts billed item quantities cleanly without going negative', () => {
  const catalog: CatalogItem[] = [
    { id: 'i1', name: 'Basmati Rice', unit: 'kg', rate: 110, gstRate: 0, stockQty: 25, minThreshold: 5 },
    { id: 'i2', name: 'Sugar', unit: 'kg', rate: 45, gstRate: 0, stockQty: 3, minThreshold: 5 },
  ];
  const items: BillItem[] = [
    { id: '1', name: 'basmati rice', qty: 4, rate: 110, discountPercent: 0, amount: 440 },
    { id: '2', name: 'Sugar', qty: 5, rate: 45, discountPercent: 0, amount: 225 },
  ];
  const updated = deductInventoryForBill(catalog, items);
  assert.equal(updated[0].stockQty, 21);
  assert.equal(updated[1].stockQty, 0);
});

test('Business Tools: Galla Close, Margin/Markup, Loose Weight, Vyaj/EMI, Combo & Split', () => {
  const today = '2026-12-16';
  const bills: Bill[] = [
    { id: 'b1', invoiceNumber: 'INV-1', date: today, customerName: 'C1', customerPhone: '', items: [], subtotal: 1000, discountTotal: 0, taxType: 'NONE', taxRate: 0, cgst: 0, sgst: 0, igst: 0, totalAmount: 1000, paymentStatus: 'Cash', createdAt: 1 },
    { id: 'b2', invoiceNumber: 'INV-2', date: today, customerName: 'C2', customerPhone: '', items: [], subtotal: 600, discountTotal: 0, taxType: 'NONE', taxRate: 0, cgst: 0, sgst: 0, igst: 0, totalAmount: 600, paymentStatus: 'UPI', createdAt: 2 },
  ];
  const txs: KhataTransaction[] = [
    { id: 't1', customerId: 'c1', customerName: 'C1', customerPhone: '', type: 'YOU_GOT', amount: 400, date: today, description: '', createdAt: 3 },
  ];
  const cashbook: CashbookEntry[] = [
    { id: 'cb1', type: 'OUT', amount: 150, category: 'Tea', note: 'Chai', date: today, createdAt: 4 },
  ];

  const galla = computeTodayGallaSummary(bills, txs, cashbook, today);
  assert.equal(galla.cashSales, 1000);
  assert.equal(galla.upiSales, 600);
  assert.equal(galla.collectedUdhaar, 400);
  assert.equal(galla.netGallaCash, 1250); // 1000 + 400 - 150

  const margin = calculateMarginMarkup(800, 1000, 0, 0, true);
  assert.equal(margin.netProfit, 200);
  assert.equal(margin.marginPercent, 20);
  assert.equal(margin.markupPercent, 25);

  const loose = calculateLooseWeightPrice(200, 'kg', 250);
  assert.equal(loose.priceForQty, 50);

  const vyaj = calculateVyajOrEmi(10000, 2, 6, 'monthly_saikda', 'simple');
  assert.equal(vyaj.totalInterest, 1200);
  assert.equal(vyaj.totalPayable, 11200);
  assert.equal(vyaj.monthlyEmi, 1785.26);

  const bankEmi = calculateVyajOrEmi(10000, 24, 6, 'annual_percent', 'emi');
  assert.equal(bankEmi.monthlyEmi, 1785.26);

  const combo = calculateComboComparison(100, 2, 1, 80, 25);
  assert.equal(combo.bogoTotal, 200);
  assert.equal(combo.bestOffer, 'BOGO');

  const split = calculateSplitPayment(1000, 400, 350, 2);
  assert.equal(split.pendingUdhaar, 250);
  assert.equal(split.perPersonShare, 500);
  assert.equal(split.status, 'PENDING_UDHAAR');
});

test('Khata Due Status & CSV Export', () => {
  assert.equal(getDueStatus('2026-12-16', 500, '2026-12-16'), 'DUE_TODAY');
  assert.equal(getDueStatus('2026-12-14', 500, '2026-12-16'), 'OVERDUE');
  assert.equal(getDueStatus('2026-12-20', 500, '2026-12-16'), 'UPCOMING');
  assert.equal(getDueStatus('2026-12-14', 0, '2026-12-16'), 'NONE');

  const customers: Customer[] = [
    { id: 'c1', name: 'Ravi, Sharma', phone: '9999999999', runningBalance: 500, lastTransactionAt: 1, createdAt: 1 },
  ];
  const txs: KhataTransaction[] = [
    { id: 't1', customerId: 'c1', customerName: 'Ravi, Sharma', customerPhone: '9999999999', type: 'YOU_GAVE', amount: 500, date: '2026-12-16', description: 'Sugar & Rice', createdAt: 1 },
  ];
  const csv = buildLedgerCsv(customers, txs);
  assert.ok(csv.includes('"Ravi, Sharma"'));
  assert.ok(csv.includes('You Gave (Debit)'));
});

test('Monthly GST Summary: computes net CGST, SGST, IGST, slabs, and CSV return accurately', () => {
  const bills: Bill[] = [
    {
      id: 'b1',
      invoiceNumber: 'INV-2026-001',
      date: '2026-12-05',
      customerName: 'A',
      customerPhone: '',
      items: [],
      subtotal: 1000,
      discountTotal: 0,
      taxType: 'GST',
      taxRate: 18,
      cgst: 90,
      sgst: 90,
      igst: 0,
      totalAmount: 1180,
      paymentStatus: 'Cash',
      createdAt: 1,
    },
    {
      id: 'b2',
      invoiceNumber: 'INV-2026-002',
      date: '2026-12-10',
      customerName: 'B',
      customerPhone: '',
      items: [],
      subtotal: 2000,
      discountTotal: 0,
      taxType: 'IGST',
      taxRate: 12,
      cgst: 0,
      sgst: 0,
      igst: 240,
      totalAmount: 2240,
      paymentStatus: 'UPI',
      createdAt: 2,
    },
    {
      id: 'b3',
      invoiceNumber: 'INV-2026-003',
      date: '2026-12-12',
      customerName: 'C',
      customerPhone: '',
      items: [],
      subtotal: 500,
      discountTotal: 0,
      taxType: 'NONE',
      taxRate: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalAmount: 500,
      paymentStatus: 'Cash',
      createdAt: 3,
    },
    {
      id: 'b4',
      invoiceNumber: 'INV-2026-000',
      date: '2026-11-20',
      customerName: 'Prev',
      customerPhone: '',
      items: [],
      subtotal: 1000,
      discountTotal: 0,
      taxType: 'GST',
      taxRate: 5,
      cgst: 25,
      sgst: 25,
      igst: 0,
      totalAmount: 1050,
      paymentStatus: 'Cash',
      createdAt: 0,
    },
  ];

  const months = getAvailableGstMonths(bills);
  assert.ok(months.includes('2026-12'));
  assert.ok(months.includes('2026-11'));

  const dec = computeMonthlyGstSummary(bills, '2026-12');
  assert.equal(dec.totalInvoices, 3);
  assert.equal(dec.gstInvoicesCount, 2);
  assert.equal(dec.nonGstInvoicesCount, 1);
  assert.equal(dec.totalTaxableValue, 3000);
  assert.equal(dec.nonGstSales, 500);
  assert.equal(dec.totalGrossSales, 3920);
  assert.equal(dec.totalCgst, 90);
  assert.equal(dec.totalSgst, 90);
  assert.equal(dec.totalIgst, 240);
  assert.equal(dec.netTotalGst, 420);
  assert.equal(dec.slabs.length, 2);
  assert.equal(dec.slabs[0].rate, 12);
  assert.equal(dec.slabs[1].rate, 18);

  // Verify 5-slab chart buckets (0%, 5%, 12%, 18%, 28%)
  assert.deepEqual(
    dec.slabChart.map((s) => s.rate),
    [0, 5, 12, 18, 28]
  );
  assert.equal(dec.slabChart[0].salesTotal, 500);
  assert.equal(dec.slabChart[2].salesTotal, 2240);
  assert.equal(dec.slabChart[3].salesTotal, 1180);

  const shop = { shopName: 'BillBook Store', ownerName: 'Raj', phone: '9999999999', address: 'Jaipur', gstin: '08ABCDE1234F1Z5', upiId: '' };
  const csv = buildMonthlyGstCsv(dec, shop);
  assert.ok(csv.includes('Net CGST,90'));
  assert.ok(csv.includes('Net IGST,240'));
  assert.ok(csv.includes('INV-2026-002'));
  assert.ok(!csv.includes('INV-2026-000'));
});

test('Photo Utils: validates data URLs and computes customer initials accurately', () => {
  assert.equal(getCustomerInitials('Ramesh Kumar'), 'RK');
  assert.equal(getCustomerInitials('Sita'), 'SI');
  assert.equal(getCustomerInitials('   '), 'CU');

  assert.equal(isValidPhotoDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isValidPhotoDataUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidPhotoDataUrl('https://example.com/pic.jpg'), false);
  assert.equal(isValidPhotoDataUrl(undefined), false);
});

test('Ecosystem Constants: exact non-truncated URLs and support email', () => {
  assert.equal(URL_JOBREADY, 'https://jobready-resume-cv-maker.web.app/');
  assert.equal(URL_PUREPDF, 'https://purepdf-offline-pdf-scan-72f70.web.app/');
  assert.equal(URL_ROYAL_VAULT, 'https://calculator-royal-vault.web.app/');
  assert.equal(URL_DIGITAL_SEVA, 'https://rr-digital-seva.web.app/');
  assert.equal(URL_STYLISH_FONTS, 'https://stylish-fonts-nicknames.web.app/');
  assert.equal(URL_RR_WEBSITE, 'https://rr-tech-labs.web.app/');
  assert.equal(URL_INSTAGRAM, 'https://instagram.com/rrtech_labs_official?fqnt=M2Roa2lvM2JwbW0x');
  assert.equal(URL_TELEGRAM, 'https://t.me/rrtechlabs_official');
  assert.equal(URL_WHATSAPP_CHANNEL, 'https://whatsapp.com/channel/0029VbAJ6Hf7j6gE2eUF6a2Z');
  assert.equal(SUPPORT_EMAIL, 'royalrajawat247@gmail.com');
});

test('Bill PDF Snippet: generates valid PDF 1.4 invoice summary with GST and item lines', () => {
  const bill: Bill = {
    id: 'b-pdf-1',
    invoiceNumber: 'INV-2026-088',
    date: '2026-12-29',
    customerName: 'Vikram Traders',
    customerPhone: '9876543210',
    items: [
      { id: '1', name: 'Toor Dal 5kg', qty: 2, rate: 550, discountPercent: 0, amount: 1100 },
    ],
    subtotal: 1100,
    discountTotal: 0,
    taxType: 'GST',
    taxRate: 5,
    cgst: 27.5,
    sgst: 27.5,
    igst: 0,
    totalAmount: 1155,
    paymentStatus: 'UPI',
    createdAt: 1,
  };
  const shop = {
    shopName: 'Mahaveer Mart',
    ownerName: 'Raj',
    phone: '9876500000',
    address: 'Jaipur',
    gstin: '08ABCDE1234F1Z5',
    upiId: 'mahaveer@upi',
  };
  const bytes = buildBillPdfBytes(bill, shop, 'en');
  const text = new TextDecoder().decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.includes('MAHAVEER MART'));
  assert.ok(text.includes('INV-2026-088'));
  assert.ok(text.includes('Toor Dal 5kg'));
  assert.ok(text.includes('CGST \\(2.5%\\)'));
  assert.ok(text.includes('SGST \\(2.5%\\)'));
  assert.ok(text.includes('Rs. 1155.00'));
  assert.ok(text.includes('\nxref\n'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));

  const blob = buildBillPdfBlob(bill, shop, 'en');
  assert.equal(blob.type, 'application/pdf');
  assert.ok(blob.size > 400);
});

test('Tilt 3D: computes centered, edge-clamped (-6deg to 6deg), and zero-rect tilt angles accurately', () => {
  const rect = { left: 100, top: 200, width: 200, height: 100 };

  const center = computeTiltAngles(200, 250, rect, 6);
  assert.equal(Object.is(center.rotateX, 0), true);
  assert.equal(Object.is(center.rotateY, 0), true);
  assert.equal(center.glareX, 50);
  assert.equal(center.glareY, 50);

  const topRight = computeTiltAngles(300, 200, rect, 6);
  assert.equal(topRight.rotateY, 6);
  assert.equal(topRight.rotateX, 6);
  assert.equal(topRight.glareX, 100);
  assert.equal(topRight.glareY, 0);

  // Outside bounds & higher requested maxTiltDeg should still clamp within [-6, 6]
  const outOfBounds = computeTiltAngles(-50, 999, rect, 12);
  assert.equal(outOfBounds.rotateY, -6);
  assert.equal(outOfBounds.rotateX, -6);
  assert.equal(outOfBounds.glareX, 0);
  assert.equal(outOfBounds.glareY, 100);

  const emptyRect = computeTiltAngles(10, 10, { left: 0, top: 0, width: 0, height: 0 });
  assert.deepEqual(emptyRect, { rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
});

test('Catalog Autocomplete: suggests matching saved items starting at 1 char with prefix priority', () => {
  const catalog: CatalogItem[] = [
    { id: '1', name: 'Wheat Flour', unit: 'kg', rate: 40, gstRate: 0, stockQty: 20, minThreshold: 5 },
    { id: '2', name: 'Basmati Rice', unit: 'kg', rate: 120, gstRate: 5, stockQty: 15, minThreshold: 4 },
    { id: '3', name: 'Brown Sugar', unit: 'kg', rate: 65, gstRate: 5, stockQty: 12, minThreshold: 3 },
  ];

  assert.deepEqual(filterCatalogSuggestions(catalog, ''), []);
  const matchesB = filterCatalogSuggestions(catalog, 'b');
  assert.equal(matchesB.length, 2);
  assert.equal(matchesB[0].name, 'Basmati Rice');

  const matchesRice = filterCatalogSuggestions(catalog, 'rice');
  assert.equal(matchesRice.length, 1);
  assert.equal(matchesRice[0].rate, 120);
  assert.equal(matchesRice[0].gstRate, 5);
});

test('Net Profit & Daily Backup: computes Collected Sales - Expenses and 24h backup due threshold', () => {
  const bills: Bill[] = [
    { id: 'b1', invoiceNumber: 'INV-1', date: '2026-12-17', customerName: 'A', customerPhone: '', items: [], subtotal: 1000, discountTotal: 0, taxType: 'NONE', taxRate: 0, cgst: 0, sgst: 0, igst: 0, totalAmount: 1000, paymentStatus: 'UPI', createdAt: 1 },
    { id: 'b2', invoiceNumber: 'INV-2', date: '2026-12-17', customerName: 'B', customerPhone: '', items: [], subtotal: 600, discountTotal: 0, taxType: 'NONE', taxRate: 0, cgst: 0, sgst: 0, igst: 0, totalAmount: 600, paidAmount: 250, paymentStatus: 'Credit', createdAt: 2 },
  ];
  const expenses: ExpenseEntry[] = [
    { id: 'e1', category: 'Rent', amount: 400, note: 'Rent', date: '2026-12-17', createdAt: 1 },
    { id: 'e2', category: 'Stock', amount: 150, note: 'Stock', date: '2026-12-17', createdAt: 2 },
  ];

  const profit = computeNetProfitSummary(bills, expenses);
  assert.equal(profit.collectedSales, 1250);
  assert.equal(profit.totalExpenses, 550);
  assert.equal(profit.netProfit, 700);
  assert.equal(normalizeExpenseCategory('Stock'), 'Stock Purchase');
  assert.equal(normalizeExpenseCategory('Fuel'), 'Other');

  const now = 1_700_000_000_000;
  assert.equal(isDailyBackupDue(false, null, now), false);
  assert.equal(isDailyBackupDue(true, null, now), true);
  assert.equal(isDailyBackupDue(true, now - BACKUP_REMINDER_INTERVAL_MS + 60_000, now), false);
  assert.equal(isDailyBackupDue(true, now - BACKUP_REMINDER_INTERVAL_MS - 1_000, now), true);
});

test('Khata Tagging & Categorization: parses tags and filters customers by business type, location, and tags', () => {
  assert.deepEqual(parseCustomerTags(' VIP, monthly bill , vip, Cash Only '), [
    'VIP',
    'monthly bill',
    'Cash Only',
  ]);

  const customers: Customer[] = [
    {
      id: 'c1',
      name: 'Gupta Kirana',
      phone: '9876543210',
      businessType: 'Wholesale / Thok',
      location: 'Main Market',
      tags: ['VIP', 'Monthly Bill'],
      runningBalance: 1500,
      lastTransactionAt: 1,
      createdAt: 1,
    },
    {
      id: 'c2',
      name: 'Sharma Hardware',
      phone: '9123456780',
      businessType: 'Contractor',
      location: 'Station Road',
      tags: ['Priority'],
      runningBalance: 0,
      lastTransactionAt: 2,
      createdAt: 2,
    },
  ];

  const opts = extractCustomerFilterOptions(customers);
  assert.deepEqual(opts.businessTypes, ['Contractor', 'Wholesale / Thok']);
  assert.deepEqual(opts.locations, ['Main Market', 'Station Road']);
  assert.deepEqual(opts.tags, ['Monthly Bill', 'Priority', 'VIP']);

  assert.equal(
    filterKhataCustomers(customers, { businessTypeFilter: 'Wholesale / Thok' }).length,
    1
  );
  assert.equal(
    filterKhataCustomers(customers, { locationFilter: 'Station Road' })[0].name,
    'Sharma Hardware'
  );
  assert.equal(
    filterKhataCustomers(customers, { tagFilter: 'vip' })[0].id,
    'c1'
  );
  assert.equal(
    filterKhataCustomers(customers, { searchQuery: 'Main Market' })[0].id,
    'c1'
  );
});

test('Overdue Credit Threshold: evaluates subtle pulse triggers strictly above threshold unless future/today promise set', () => {
  const today = '2026-12-17';

  assert.equal(resolveOverdueCreditThreshold(undefined), DEFAULT_OVERDUE_CREDIT_THRESHOLD);
  assert.equal(resolveOverdueCreditThreshold(-100), DEFAULT_OVERDUE_CREDIT_THRESHOLD);
  assert.equal(resolveOverdueCreditThreshold(5000), 5000);

  // At exact threshold -> does NOT exceed -> no pulse
  const exactAtThreshold = evaluateCustomerCreditBadge(
    { runningBalance: 2000, dueDate: '2026-12-10' },
    undefined,
    today
  );
  assert.equal(exactAtThreshold.exceedsThreshold, false);
  assert.equal(exactAtThreshold.shouldPulse, false);

  // Above threshold with overdue due date -> pulses
  const overdueAbove = evaluateCustomerCreditBadge(
    { runningBalance: 2500, dueDate: '2026-12-16' },
    undefined,
    today
  );
  assert.equal(overdueAbove.exceedsThreshold, true);
  assert.equal(overdueAbove.isOverdueDate, true);
  assert.equal(overdueAbove.shouldPulse, true);

  // Above threshold with no due date set -> pulses
  const unscheduledAbove = evaluateCustomerCreditBadge(
    { runningBalance: 3500 },
    undefined,
    today
  );
  assert.equal(unscheduledAbove.exceedsThreshold, true);
  assert.equal(unscheduledAbove.isOverdueDate, false);
  assert.equal(unscheduledAbove.shouldPulse, true);

  // Above threshold with upcoming or today due date -> does NOT pulse yet
  const futureDue = evaluateCustomerCreditBadge(
    { runningBalance: 5000, dueDate: '2026-12-20' },
    undefined,
    today
  );
  assert.equal(futureDue.exceedsThreshold, true);
  assert.equal(futureDue.shouldPulse, false);

  const dueToday = evaluateCustomerCreditBadge(
    { runningBalance: 5000, dueDate: today },
    undefined,
    today
  );
  assert.equal(dueToday.shouldPulse, false);

  // Custom threshold works properly & negative/zero balances never pulse
  const customThresholdOk = evaluateCustomerCreditBadge(
    { runningBalance: 4500, dueDate: '2026-12-10' },
    5000,
    today
  );
  assert.equal(customThresholdOk.shouldPulse, false);

  const customThresholdExceeded = evaluateCustomerCreditBadge(
    { runningBalance: 5500, dueDate: '2026-12-10' },
    5000,
    today
  );
  assert.equal(customThresholdExceeded.shouldPulse, true);

  assert.equal(
    evaluateCustomerCreditBadge({ runningBalance: -3000 }, 1000, today).shouldPulse,
    false
  );
  assert.equal(
    evaluateCustomerCreditBadge({ runningBalance: 0 }, 1000, today).shouldPulse,
    false
  );
});

test('Khata Overdue Only Filter: isolates strictly customers past their due dates with positive balance', () => {
  const today = '2026-12-17';
  const customers: Customer[] = [
    {
      id: 'o1',
      name: 'Overdue Customer',
      phone: '9000000001',
      dueDate: '2026-12-10',
      runningBalance: 1200,
      lastTransactionAt: 1,
      createdAt: 1,
    },
    {
      id: 'o2',
      name: 'Due Today Customer',
      phone: '9000000002',
      dueDate: '2026-12-17',
      runningBalance: 3000,
      lastTransactionAt: 2,
      createdAt: 2,
    },
    {
      id: 'o3',
      name: 'Upcoming Customer',
      phone: '9000000003',
      dueDate: '2026-12-25',
      runningBalance: 5000,
      lastTransactionAt: 3,
      createdAt: 3,
    },
    {
      id: 'o4',
      name: 'Settled Past Date',
      phone: '9000000004',
      dueDate: '2026-12-01',
      runningBalance: 0,
      lastTransactionAt: 4,
      createdAt: 4,
    },
    {
      id: 'o5',
      name: 'No Due Date',
      phone: '9000000005',
      runningBalance: 4000,
      lastTransactionAt: 5,
      createdAt: 5,
    },
  ];

  const overdueOnly = filterKhataCustomers(customers, {
    balanceFilter: 'OVERDUE',
    todayDate: today,
  });
  assert.deepEqual(
    overdueOnly.map((c) => c.id),
    ['o1']
  );
});

test('Monthly GST Comparison: compares CGST, SGST, and IGST totals and share percentages accurately', () => {
  const split = computeTaxComponentComparison({
    totalCgst: 450,
    totalSgst: 450,
    totalIgst: 100,
    netTotalGst: 1000,
  });
  assert.equal(split.length, 3);
  assert.deepEqual(split[0], { key: 'CGST', amount: 450, sharePercent: 45, relativeBarPercent: 100 });
  assert.deepEqual(split[1], { key: 'SGST', amount: 450, sharePercent: 45, relativeBarPercent: 100 });
  assert.deepEqual(split[2], { key: 'IGST', amount: 100, sharePercent: 10, relativeBarPercent: 22 });

  const zeroSplit = computeTaxComponentComparison({
    totalCgst: 0,
    totalSgst: 0,
    totalIgst: 0,
    netTotalGst: 0,
  });
  assert.deepEqual(
    zeroSplit.map((z) => z.relativeBarPercent),
    [0, 0, 0]
  );
});

