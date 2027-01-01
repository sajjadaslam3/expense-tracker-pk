// All the arithmetic. Every function here is pure: entries in, numbers out.
// Results are in paisa unless the name says otherwise.

import { dayInMonth, shiftMonth, toPaisa } from './format.js';

const byTime = (a, b) => a.date.localeCompare(b.date) || a.at - b.at;

/** What one entry does to one account's balance. */
export function effect(entry, accountId) {
  const amount = toPaisa(entry.amount);
  if (entry.kind === 'transfer') {
    return (entry.to === accountId ? amount : 0) - (entry.account === accountId ? amount : 0);
  }
  if (entry.account !== accountId) return 0;
  return entry.kind === 'expense' ? -amount : amount;
}

/** An account's balance, optionally as if one entry did not exist. */
export function balance(entries, accountId, skipId) {
  return entries.reduce((sum, e) => (e.id === skipId ? sum : sum + effect(e, accountId)), 0);
}

export const total = (entries) => entries.reduce((sum, e) => sum + toPaisa(e.amount), 0);

/** Totals per category as [categoryId, paisa], largest first. */
export function totalsByCategory(expenses) {
  const totals = new Map();
  for (const e of expenses) {
    totals.set(e.category, (totals.get(e.category) || 0) + toPaisa(e.amount));
  }
  return [...totals].sort((a, b) => b[1] - a[1]);
}

/**
 * Money moved into savings, less money taken back out.
 * `isSavings(accountId)` says which accounts are savings. With `accountId`,
 * only that one is counted.
 */
export function savedAmount(entries, isSavings, accountId) {
  const counts = (id) => !accountId || id === accountId;
  let sum = 0;
  for (const e of entries) {
    if (e.kind !== 'transfer') continue;
    const into = isSavings(e.to) && !isSavings(e.account);
    const outOf = isSavings(e.account) && !isSavings(e.to);
    if (into && counts(e.to)) sum += toPaisa(e.amount);
    if (outOf && counts(e.account)) sum -= toPaisa(e.amount);
  }
  return sum;
}

/** Fuel entries of a category that have litres or a meter reading, oldest first. */
export function fuelLog(entries, categoryId) {
  return entries
    .filter((e) => e.kind === 'expense' && e.category === categoryId && (e.litres || e.meter))
    .sort(byTime);
}

/**
 * One trip per pair of meter readings. Fuel bought after the first reading, up
 * to and including the second, is what the trip used. `litres` is 0 when any
 * purchase in the trip has no litres, because an average would then be wrong.
 */
export function fuelTrips(entries, categoryId) {
  const trips = [];
  let lastMeter = 0;
  let litres = 0;
  let cost = 0;
  let complete = true;
  const purchases = entries
    .filter((e) => e.kind === 'expense' && e.category === categoryId)
    .sort(byTime);

  for (const e of purchases) {
    litres += e.litres || 0;
    cost += toPaisa(e.amount);
    if (!e.litres) complete = false;
    if (!e.meter) continue;
    if (lastMeter && e.meter > lastMeter) {
      trips.push({
        date: e.date,
        month: e.date.slice(0, 7),
        km: e.meter - lastMeter,
        litres: complete ? litres : 0,
        cost,
      });
    }
    lastMeter = e.meter;
    litres = 0;
    cost = 0;
    complete = true;
  }
  return trips;
}

/**
 * Salary entries that are due by `today`, and the next month to pay.
 * Each month has a fixed id, so a salary can never be added twice.
 */
export function salaryDue(salary, entries, today, now = Date.now()) {
  const due = [];
  let next = salary?.next;
  if (!salary?.on || !(salary.amount > 0)) return { due, next };

  const known = new Set(entries.map((e) => e.id));
  for (let i = 0; i < 24; i++) {
    const date = dayInMonth(next, salary.day);
    if (date > today) break;
    const id = `salary-${next}`;
    if (!known.has(id)) {
      due.push({
        id,
        kind: 'income',
        salary: true,
        amount: salary.amount,
        account: salary.account,
        date,
        month: next,
        note: '',
        at: now,
      });
    }
    next = shiftMonth(next, 1);
  }
  return { due, next };
}
