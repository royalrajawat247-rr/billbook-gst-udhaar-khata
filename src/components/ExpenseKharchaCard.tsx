import React, { useState } from 'react';
import { PieChart, Trash2, TrendingUp } from 'lucide-react';
import { Bill, ExpenseCategory, ExpenseEntry, Language } from '../types';
import { formatINR } from '../utils/billing';
import {
  computeNetProfitSummary,
  normalizeExpenseCategory,
  PRIMARY_EXPENSE_CATEGORIES,
} from '../utils/businessTools';

interface ExpenseKharchaCardProps {
  bills: Bill[];
  expenses: ExpenseEntry[];
  lang: Language;
  onAddExpense: (entry: Omit<ExpenseEntry, 'id' | 'createdAt'>) => void;
  onDeleteExpense: (id: string) => void;
  titlePrefix?: string;
}

const CATEGORY_LABELS_HI: Record<'Rent' | 'Electricity' | 'Stock Purchase' | 'Staff' | 'Other', string> = {
  Rent: 'किराया (Rent)',
  Electricity: 'बिजली (Electricity)',
  'Stock Purchase': 'स्टॉक खरीद (Stock)',
  Staff: 'स्टाफ वेतन (Staff)',
  Other: 'अन्य खर्च (Other)',
};

export const ExpenseKharchaCard: React.FC<ExpenseKharchaCardProps> = ({
  bills,
  expenses,
  lang,
  onAddExpense,
  onDeleteExpense,
  titlePrefix,
}) => {
  const isHi = lang === 'hi';
  const today = new Date().toISOString().split('T')[0];

  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Rent');
  const [expAmount, setExpAmount] = useState('');
  const [expNote, setExpNote] = useState('');

  const profitSummary = computeNetProfitSummary(bills, expenses);

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expAmount);
    if (!amt || amt <= 0) return;
    onAddExpense({
      category: expCategory,
      amount: amt,
      note: expNote.trim() || expCategory,
      date: today,
    });
    setExpAmount('');
    setExpNote('');
  };

  return (
    <section
      className="glass-panel specular-card border border-amber-500/30 rounded-2xl p-3 shadow-xl text-zinc-100 space-y-2.5"
      aria-label={isHi ? 'दुकान खर्चा व शुद्ध लाभ ट्रैकर' : 'Kharcha Expenses and Net Profit Tracker'}
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
        <div className="flex items-center gap-2 min-w-0">
          <PieChart width={16} height={16} className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <div className="min-w-0">
            <h3 className="text-[15px] sm:text-base font-bold text-white truncate">
              {titlePrefix ? `${titlePrefix} ` : ''}
              {isHi ? 'खर्चा / व्यय ट्रैकर (Kharcha)' : 'Kharcha / Expenses Tracker'}
            </h3>
            <p className="text-[10px] text-zinc-400 truncate">
              {isHi
                ? '100% ऑफ़लाइन दुकान खर्च व शुद्ध लाभ हिसाब'
                : '100% offline shop expenses & real-time profit'}
            </p>
          </div>
        </div>
        <span className="text-xs font-black font-mono tabular-nums text-amber-400 flex-shrink-0">
          {formatINR(profitSummary.totalExpenses)}
        </span>
      </div>

      {/* Real-Time Summary Pill: Net Profit = Collected Sales - Expenses */}
      <div
        className={`px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
          profitSummary.netProfit >= 0
            ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
            : 'bg-rose-950/35 border-rose-500/35 text-rose-200'
        }`}
        data-testid="net-profit-pill"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <TrendingUp
            width={16}
            height={16}
            className={`w-4 h-4 flex-shrink-0 ${
              profitSummary.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          />
          <span className="text-[11px] font-semibold">
            {isHi ? 'शुद्ध लाभ = प्राप्त बिक्री − खर्चा' : 'Net Profit = Collected Sales − Expenses'}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
          <span className="text-zinc-400">
            {formatINR(profitSummary.collectedSales)} − {formatINR(profitSummary.totalExpenses)} =
          </span>
          <span
            className={`text-sm font-black ${
              profitSummary.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {formatINR(profitSummary.netProfit)}
          </span>
        </div>
      </div>

      {/* Add Expense Form */}
      <form onSubmit={handleCreateExpense} className="space-y-1.5">
        <div className="grid grid-cols-3 gap-1.5">
          <select
            value={expCategory}
            onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
            aria-label={isHi ? 'खर्च श्रेणी' : 'Expense category'}
            className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-amber-400"
          >
            {PRIMARY_EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {isHi ? CATEGORY_LABELS_HI[cat] : cat}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            step="0.01"
            value={expAmount}
            onChange={(e) => setExpAmount(e.target.value)}
            placeholder={isHi ? '₹ राशि' : '₹ Amount'}
            aria-label={isHi ? 'खर्च राशि' : 'Expense amount'}
            className="h-9 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono tabular-nums focus:outline-none focus:border-amber-400"
          />

          <button
            type="submit"
            className="h-9 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition active:scale-95 border-b-2 border-amber-800"
          >
            {isHi ? '+ खर्चा लिखें' : '+ Log'}
          </button>
        </div>

        <input
          type="text"
          value={expNote}
          onChange={(e) => setExpNote(e.target.value)}
          placeholder={isHi ? 'विवरण / टिप्पणी (वैकल्पिक)' : 'Expense note (optional)'}
          className="w-full h-9 px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
        />
      </form>

      {/* Category Breakdown Bars */}
      <div className="space-y-1.5">
        {PRIMARY_EXPENSE_CATEGORIES.map((cat) => {
          const catTotal = expenses
            .filter((e) => normalizeExpenseCategory(e.category) === cat)
            .reduce((s, e) => s + e.amount, 0);
          const pct =
            profitSummary.totalExpenses > 0
              ? Math.round((catTotal / profitSummary.totalExpenses) * 100)
              : 0;
          return (
            <div key={cat} className="text-[11px]">
              <div className="flex justify-between text-zinc-300 mb-0.5">
                <span>{isHi ? CATEGORY_LABELS_HI[cat] : cat}</span>
                <span className="font-mono tabular-nums">
                  {formatINR(catTotal)} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {expenses.length > 0 && (
        <div className="space-y-1 max-h-28 overflow-y-auto pt-1.5 border-t border-zinc-800">
          {expenses.slice(0, 6).map((ex) => (
            <div
              key={ex.id}
              className="flex items-center justify-between text-[11px] text-zinc-400 gap-2"
            >
              <span className="truncate">
                {normalizeExpenseCategory(ex.category)}
                {ex.note && ex.note !== ex.category ? ` · ${ex.note}` : ''} · {ex.date}
              </span>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="font-mono tabular-nums text-zinc-200">{formatINR(ex.amount)}</span>
                <button
                  type="button"
                  onClick={() => onDeleteExpense(ex.id)}
                  className="text-zinc-500 hover:text-rose-400 p-0.5"
                  aria-label={`Delete expense ${ex.note || ex.category}`}
                >
                  <Trash2 width={16} height={16} className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
