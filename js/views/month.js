// The Month page: totals, spending per category, and the list of entries.

import { total, totalsByCategory } from '../calc.js';
import { dayName, money, monthName, oneDecimal, thisMonth, toPaisa } from '../format.js';
import { t } from '../i18n.js';
import { account, category, isSavings, liveAccounts, savedIn, state } from '../state.js';
import { $, esc, tile } from '../ui.js';
import { categoryBars } from './parts.js';

const isSaving = (e) => e.kind === 'transfer' && isSavings(e.to) && !isSavings(e.account);
const isFromSavings = (e) => e.kind === 'transfer' && isSavings(e.account) && !isSavings(e.to);

/** The entry's name in English. Pass it through t() to show it. */
export function entryTitle(entry) {
  if (isSaving(entry)) return 'Saving';
  if (isFromSavings(entry)) return 'Taken from savings';
  if (entry.kind === 'expense') return category(entry.category).name;
  if (entry.salary) return 'Salary';
  return { income: 'Money in', transfer: 'Transfer', adjust: 'Balance set' }[entry.kind];
}

function entryLook(entry) {
  if (isSaving(entry) || isFromSavings(entry)) return { icon: 'piggy-bank', colour: 1 };
  if (entry.kind === 'expense') return category(entry.category);
  return {
    income: { icon: 'arrow-down-left', colour: 2 },
    transfer: { icon: 'arrow-left-right', colour: 5 },
    adjust: { icon: 'wallet', colour: 3 },
  }[entry.kind];
}

function entryRow(entry) {
  const paisa = toPaisa(entry.amount);
  const from = t(account(entry.account).name);
  const details = [
    entry.kind === 'transfer' ? t('{0} to {1}', from, t(account(entry.to).name)) : from,
    entry.litres && `${oneDecimal(entry.litres)} L`,
    entry.meter && `${oneDecimal(entry.meter)} km`,
    entry.note,
  ].filter(Boolean);
  const amount = { expense: money(-paisa), income: `+${money(paisa)}` }[entry.kind] || money(paisa);

  return `
    <button class="tx" data-act="edit-entry" data-id="${esc(entry.id)}">
      ${tile(entryLook(entry))}
      <span><strong>${esc(t(entryTitle(entry)))}</strong><span class="mute">${esc(details.join(' · '))}</span></span>
      <span class="num ${entry.kind === 'income' ? 'in' : ''}">${amount}</span>
    </button>`;
}

function daySection(date, entries) {
  const spent = total(entries.filter((e) => e.kind === 'expense'));
  // An entry can count in another month than the one it is dated in.
  const year = date.slice(0, 7) === state.month ? '' : ` ${date.slice(0, 4)}`;
  return `
    <div class="day">
      <span>${dayName(date)}${year}</span>
      ${spent ? `<span class="num">${t('{0} spent', money(spent))}</span>` : ''}
    </div>
    <div class="card txs">${entries.map(entryRow).join('')}</div>`;
}

export function drawEntries() {
  const query = $('search').value.trim().toLowerCase();
  const accountId = $('account-filter').value;

  const matches = (e) => {
    if (e.month !== state.month) return false;
    if (accountId && e.account !== accountId && e.to !== accountId) return false;
    const words = [
      t(entryTitle(e)),
      e.note,
      account(e.account).name,
      e.to && account(e.to).name,
      e.amount,
    ];
    return !query || words.join(' ').toLowerCase().includes(query);
  };
  const days = new Map();
  for (const e of state.entries
    .filter(matches)
    .sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)) {
    if (!days.has(e.date)) days.set(e.date, []);
    days.get(e.date).push(e);
  }

  if (days.size) {
    $('entries').innerHTML = [...days].map(([date, list]) => daySection(date, list)).join('');
  } else if (query || accountId) {
    $('entries').innerHTML =
      `<div class="empty space-s"><p>${t('Nothing matches this search.')}</p></div>`;
  } else {
    $('entries').innerHTML = `
      <div class="empty space-s">
        <p>${t('No entries this month.')}</p>
        <button class="btn" data-act="add">${t('Add an expense')}</button>
      </div>`;
  }
}

function drawStats(entries) {
  const spent = total(entries.filter((e) => e.kind === 'expense'));
  const received = total(entries.filter((e) => e.kind === 'income'));
  const saved = savedIn(entries);
  $('stats').innerHTML = [
    ['Spent', spent],
    ['Money in', received],
    ['Saved', saved],
    ['Left over', received - spent - saved],
  ]
    .map(([name, paisa]) => `<div><span>${t(name)}</span><b class="num">${money(paisa)}</b></div>`)
    .join('');
}

function drawCategories(entries) {
  const rows = totalsByCategory(entries.filter((e) => e.kind === 'expense'));
  // Categories with a limit are shown even before anything is spent on them.
  for (const c of state.categories) {
    if (c.limit && !c.hidden && !rows.some(([id]) => id === c.id)) rows.push([c.id, 0]);
  }
  const max = Math.max(1, ...rows.flatMap(([id, spent]) => [spent, toPaisa(category(id).limit)]));
  $('month-categories').innerHTML = rows.length
    ? categoryBars(rows, max, true)
    : `<p class="mute">${t('No expenses in {0} yet.', monthName(state.month))}</p>`;
}

function drawAccountFilter() {
  const filter = $('account-filter');
  const chosen = filter.value;
  filter.innerHTML =
    `<option value="">${t('All accounts')}</option>` +
    liveAccounts()
      .map((a) => `<option value="${esc(a.id)}">${esc(t(a.name))}</option>`)
      .join('');
  filter.value = chosen;
  if (filter.selectedIndex < 0) filter.value = '';
}

export function drawMonth() {
  const entries = state.entries.filter((e) => e.month === state.month);
  $('month-name').textContent = monthName(state.month);
  $('month-now').hidden = state.month === thisMonth();
  $('start').hidden = state.entries.some((e) => e.kind === 'adjust');
  drawStats(entries);
  drawCategories(entries);
  drawAccountFilter();
  drawEntries();
}
