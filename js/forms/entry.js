// The form for an expense, money in, saving or transfer.

import { effect, fuelLog, total } from '../calc.js';
import {
  dayName,
  money,
  monthName,
  oneDecimal,
  parseNumber,
  shiftMonth,
  thisMonth,
  today,
  toPaisa,
} from '../format.js';
import { t } from '../i18n.js';
import { icon } from '../icons.js';
import { account, balanceOf, category, isFuel, isSavings, newId, state, store } from '../state.js';
import {
  $,
  accountChips,
  esc,
  saveAndClose,
  saveQuietly,
  segments,
  showError,
  tile,
  toast,
} from '../ui.js';

// In the form, putting money aside is its own kind. It is stored as a transfer
// into a savings account, so it never counts as spending.
const KINDS = [
  ['expense', 'Expense'],
  ['income', 'Money in'],
  ['save', 'Saving'],
  ['transfer', 'Transfer'],
];

// What the form holds besides its text fields.
let form = {};

const everyday = () => state.accounts.filter((a) => !a.hidden && a.type !== 'save');
const firstOther = (savings) =>
  state.accounts.find((a) => !a.hidden && (a.type === 'save') === savings && a.id !== form.account)
    ?.id || '';

// Savings accounts only hold savings: expenses and money in use the others.
function fixAccounts() {
  if (['expense', 'income', 'save'].includes(form.kind) && isSavings(form.account)) {
    form.account = firstOther(false);
  }
  if (form.kind === 'save' && !(form.to && isSavings(form.to))) form.to = firstOther(true);
  if (form.kind === 'transfer' && form.to === form.account) form.to = firstOther(false);
}

export function openEntry(entry) {
  if (entry) {
    form = {
      ...entry,
      editing: true,
      dateChosen: true,
      monthChosen: entry.month !== entry.date.slice(0, 7),
    };
    if (entry.kind === 'transfer' && isSavings(entry.to) && !isSavings(entry.account)) {
      form.kind = 'save';
    }
  } else {
    const usual = everyday().find((a) => a.id === state.prefs.lastAccount) || everyday()[0];
    form = { id: newId(), kind: 'expense', account: usual.id, category: '', date: today() };
  }
  form.to ||= firstOther(false);

  $('entry-amount').value = form.amount ?? '';
  $('entry-date').value = form.date;
  $('entry-note').value = form.note || '';
  $('entry-litres').value = form.litres || '';
  $('entry-meter').value = form.meter || '';
  showError('entry-error');
  fillMonths(form.month || form.date.slice(0, 7));
  drawEntryForm();
  $('entry-dialog').showModal();
  if (!entry) $('entry-amount').focus();
}

function fillMonths(chosen) {
  const recent = Array.from({ length: 14 }, (_, i) => shiftMonth(thisMonth(), 1 - i));
  $('entry-month').innerHTML = [...new Set([...recent, chosen])]
    .sort()
    .reverse()
    .map((month) => `<option value="${month}">${monthName(month)}</option>`)
    .join('');
  $('entry-month').value = chosen;
}

export function drawEntryForm() {
  const { kind } = form;
  const correction = kind === 'adjust';
  const title = correction ? 'Balance correction' : form.editing ? 'Edit entry' : 'Add entry';
  const from = { expense: 'Paid from', income: 'Received in', adjust: 'Account' }[kind] || 'From';

  $('entry-title').textContent = t(title);
  $('entry-delete').hidden = !form.editing;
  $('entry-kinds').hidden = correction;
  $('entry-kinds').innerHTML = segments(
    'entry-kind',
    KINDS.map(([value, label]) => [value, t(label)]),
    kind,
  );

  // A removed account is still offered when the entry already uses it.
  const choices = (chosen, fits) =>
    state.accounts.filter((a) => a.id === chosen || (!a.hidden && fits(a)));
  const anyAccount = kind === 'transfer' || correction;
  $('entry-account-label').textContent = t(from);
  $('entry-accounts').innerHTML = accountChips(
    'entry-account',
    choices(form.account, (a) => anyAccount || a.type !== 'save'),
    form.account,
  );
  $('entry-to-box').hidden = kind !== 'transfer' && kind !== 'save';
  $('entry-to-label').textContent = t(kind === 'save' ? 'Save as' : 'To');
  $('entry-to').innerHTML = accountChips(
    'entry-to',
    choices(form.to, (a) => kind !== 'save' || a.type === 'save'),
    form.to,
  );

  $('entry-category-box').hidden = kind !== 'expense';
  $('entry-fuel-box').hidden = !(kind === 'expense' && form.category && isFuel(form.category));
  $('entry-categories').innerHTML =
    state.categories
      .filter((c) => !c.hidden || c.id === form.category)
      .map(
        (c) =>
          `<button type="button" data-act="entry-category" data-id="${esc(c.id)}" aria-pressed="${c.id === form.category}">${tile(c)}${esc(t(c.name))}</button>`,
      )
      .join('') +
    `<button type="button" data-act="new-category"><span class="tile" style="--k:var(--ink)">${icon('plus')}</span>${t('New category')}</button>`;
  drawHints();
}

/** Updates what depends on the typed numbers: balance afterwards, price per litre. */
function drawHints() {
  const amount = parseNumber($('entry-amount').value);
  const litres = parseNumber($('entry-litres').value);
  $('entry-per-litre').textContent =
    amount > 0 && litres > 0 ? t('{0} per litre', money(Math.round(toPaisa(amount) / litres))) : '';

  const name = t(account(form.account).name);
  const before = balanceOf(form.account, form.editing && form.id);
  const hint = $('entry-after');
  hint.className = 'mute';
  if (Number.isNaN(amount)) {
    hint.textContent = t('{0} has {1}', name, money(before));
    return;
  }
  const kind = form.kind === 'save' ? 'transfer' : form.kind;
  const after = before + effect({ ...form, kind, amount }, form.account);
  if (after < 0) {
    hint.className = 'err';
    hint.textContent = t('{0} goes below zero: {1}. You can still save.', name, money(after));
  } else {
    hint.textContent = t('{0} after this: {1}', name, money(after));
  }
}

/** Reads an optional number. Returns undefined when empty and NaN when it is wrong. */
function optionalNumber(id, max) {
  const text = $(id).value.trim();
  if (!text) return undefined;
  const number = parseNumber(text);
  return number > 0 && number < max ? number : NaN;
}

/** The meter must go up over time. Returns an error message, or nothing. */
function meterError(entry) {
  const others = state.entries.filter((e) => e.id !== entry.id);
  const readings = fuelLog([...others, entry], entry.category).filter((e) => e.meter);
  const position = readings.indexOf(entry);
  const before = readings[position - 1];
  const after = readings[position + 1];
  const say = (message, e) => t(message, oneDecimal(e.meter), dayName(e.date));
  if (before && entry.meter <= before.meter) {
    return say('The meter showed {0} km on {1}. This reading must be higher.', before);
  }
  if (after && entry.meter >= after.meter) {
    return say('The meter showed {0} km on {1}. This reading must be lower.', after);
  }
}

/** Builds the entry from the form. Returns { entry } or { error }. */
function readForm() {
  const { kind } = form;
  const amount = parseNumber($('entry-amount').value);
  const moves = kind === 'transfer' || kind === 'save';

  if (Number.isNaN(amount) || (kind === 'adjust' ? amount === 0 : amount <= 0)) {
    return { error: 'Enter an amount, such as 500.' };
  }
  if (kind === 'expense' && !form.category) return { error: 'Pick a category.' };
  if (kind === 'save' && !form.to) {
    return { error: 'Add a savings account first, on the Accounts page.' };
  }
  if (moves && (!form.to || form.to === form.account)) {
    return { error: 'Pick two different accounts.' };
  }
  // A form left open past midnight still saves with the right day.
  const date = form.dateChosen ? $('entry-date').value : today();
  if (!date) return { error: 'Pick a date.' };

  const entry = {
    id: form.id,
    kind: moves ? 'transfer' : kind,
    amount,
    account: form.account,
    date,
    month: form.monthChosen ? $('entry-month').value : date.slice(0, 7),
    note: $('entry-note').value.trim(),
    at: form.at || Date.now(),
  };
  if (moves) entry.to = form.to;
  if (kind === 'income' && form.salary) entry.salary = true;
  if (kind === 'expense') {
    entry.category = form.category;
    if (isFuel(form.category)) {
      const litres = optionalNumber('entry-litres', 2000);
      const meter = optionalNumber('entry-meter', 1e7);
      if (Number.isNaN(litres)) return { error: 'Enter litres as a number, such as 12.5.' };
      if (Number.isNaN(meter)) {
        return { error: 'Enter the meter reading as a number, such as 45200.' };
      }
      if (litres) entry.litres = litres;
      if (meter) {
        entry.meter = meter;
        const error = meterError(entry);
        if (error) return { error };
      }
    }
  }
  return { entry };
}

function savedMessage(entry) {
  const { name, limit } = category(entry.category);
  if (entry.kind === 'expense' && limit) {
    // state already holds the new entry here
    const spent = total(
      state.entries.filter(
        (e) => e.kind === 'expense' && e.category === entry.category && e.month === entry.month,
      ),
    );
    const over = spent - toPaisa(limit);
    if (over > 0) return t('Saved. {0} is over its limit by {1}.', t(name), money(over));
  }
  return t('Saved in {0}', monthName(entry.month));
}

function submit(event) {
  event.preventDefault();
  const { entry, error } = readForm();
  if (error) {
    showError('entry-error', error);
    return;
  }
  saveAndClose('entry-dialog', 'entry-error', () => {
    store.update((data) => {
      data.entries[entry.id] = entry;
      if (!isSavings(entry.account)) data.prefs.lastAccount = entry.account;
    });
    toast(savedMessage(entry));
  });
}

function remove() {
  const entry = state.entries.find((e) => e.id === form.id);
  if (!entry) return;
  const putBack = () =>
    saveQuietly(
      () => store.update((data) => void (data.entries[entry.id] = entry)),
      'Entry restored',
    );
  saveAndClose('entry-dialog', 'entry-error', () => {
    store.update((data) => void delete data.entries[entry.id]);
    toast('Entry deleted', putBack);
  });
}

function choose(change) {
  Object.assign(form, change);
  drawEntryForm();
}

/** Used when a category is made while this form is open. */
export const pickCategory = (id) => choose({ category: id });

export const entryActions = {
  add: () => openEntry(),
  'edit-entry': (id) => {
    const entry = state.entries.find((e) => e.id === id);
    if (entry) openEntry(entry);
  },
  'entry-kind': (kind) => {
    form.kind = kind;
    fixAccounts();
    drawEntryForm();
  },
  'entry-account': (id) => choose({ account: id }),
  'entry-to': (id) => choose({ to: id }),
  'entry-category': pickCategory,
  'delete-entry': remove,
};

export function setUpEntryForm() {
  $('entry-form').addEventListener('submit', submit);
  $('entry-amount').addEventListener('input', drawHints);
  $('entry-litres').addEventListener('input', drawHints);
  $('entry-date').addEventListener('change', () => {
    form.dateChosen = true;
    const date = $('entry-date').value;
    if (date && !form.monthChosen) fillMonths(date.slice(0, 7));
  });
  $('entry-month').addEventListener('change', () => (form.monthChosen = true));
}
