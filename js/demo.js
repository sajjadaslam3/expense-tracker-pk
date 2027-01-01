// Made-up data for the demo (add ?demo to the address). It is the same on every
// visit apart from the dates, which follow today. None of it is a real record.

import { dayInMonth, shiftMonth, thisMonth, today } from './format.js';
import { cleanData } from './model.js';

// [day, category, account, amount, note]
const MONTHLY = [
  [2, 'groceries', 'bank', 9200, 'Monthly groceries'],
  [4, 'mobile', 'jazzcash', 1500, ''],
  [5, 'bills', 'bank', 7400, 'Electricity'],
  [7, 'eating-out', 'cash', 2300, 'Family dinner'],
  [9, 'bills', 'jazzcash', 1650, 'Gas'],
  [11, 'groceries', 'cash', 3100, 'Fruit and vegetables'],
  [13, 'medicine', 'cash', 1250, ''],
  [16, 'shopping', 'bank', 4800, 'Clothes'],
  [18, 'groceries', 'cash', 2700, ''],
  [21, 'eating-out', 'jazzcash', 1400, ''],
  [22, 'pets', 'cash', 1100, ''],
];

// [day, litres, km since the last fill]
const FUEL = [
  [3, 11.5, 484],
  [12, 12, 521],
  [20, 10.8, 448],
];
const PRICE_PER_LITRE = 250;

// How dear each of the six months is, so that they do not all look the same.
const LEVELS = [0.92, 1.08, 0.97, 1.15, 0.9, 1];

export function demoData() {
  const entries = {};
  const add = (entry) => {
    if (entry.date > today()) return;
    const id = `demo-${Object.keys(entries).length + 1}`;
    entries[id] = { id, month: entry.date.slice(0, 7), at: Object.keys(entries).length, ...entry };
  };

  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(thisMonth(), i - 5));
  const opening = { cash: 16000, bank: 46000, jazzcash: 6500, 'save-bond': 15000 };
  for (const [account, amount] of Object.entries(opening)) {
    add({ kind: 'adjust', account, amount, date: `${months[0]}-01` });
  }

  let meter = 20000;
  months.forEach((month, n) => {
    const on = (day) => dayInMonth(month, day);
    add({ kind: 'income', salary: true, account: 'bank', amount: 80000, date: on(1) });
    add({ kind: 'transfer', account: 'bank', to: 'cash', amount: 19000, date: on(2), note: 'ATM' });
    add({ kind: 'transfer', account: 'bank', to: 'jazzcash', amount: 5000, date: on(3) });
    add({
      kind: 'transfer',
      account: 'bank',
      to: 'save-bank',
      amount: 6000 + n * 500,
      date: on(6),
    });
    for (const [day, category, account, amount, note] of MONTHLY) {
      add({
        kind: 'expense',
        category,
        account,
        amount: Math.round((amount * LEVELS[n]) / 10) * 10,
        note,
        date: on(day),
      });
    }
    for (const [day, litres, km] of FUEL) {
      meter += km - n * 3;
      const amount = litres * PRICE_PER_LITRE;
      add({
        kind: 'expense',
        category: 'petrol',
        account: 'cash',
        amount,
        litres,
        meter,
        date: on(day),
      });
    }
  });

  const limit = (id, name, icon, colour, order, amount) => ({
    [id]: { id, name, icon, colour, order, limit: amount },
  });
  return cleanData({
    entries,
    categories: {
      ...limit('petrol', 'Petrol', 'fuel', 1, 0, 10000),
      ...limit('groceries', 'Groceries', 'shopping-basket', 6, 1, 16000),
      ...limit('eating-out', 'Eating out', 'utensils', 0, 3, 4000),
    },
    salary: { on: true, amount: 80000, day: 1, account: 'bank', next: shiftMonth(thisMonth(), 1) },
  });
}
