// The form for one account, and the first-time form for all balances.

import { parseNumber, thisMonth, today, toPaisa } from '../format.js';
import { t } from '../i18n.js';
import { account, balanceOf, isSavings, newId, state, store } from '../state.js';
import { $, esc, saveAndClose, saveQuietly, segments, showError, toast } from '../ui.js';

let form = {};

/** An entry that corrects a balance. It counts as neither spending nor income. */
const correction = (accountId, paisa) => ({
  id: newId(),
  kind: 'adjust',
  amount: paisa / 100,
  account: accountId,
  date: today(),
  month: thisMonth(),
  note: '',
  at: Date.now(),
});

function open(existing) {
  form = existing
    ? { ...existing, editing: true }
    : { id: newId(), name: '', type: 'bank', order: Date.now() };
  form.shownBalance = existing ? String(balanceOf(existing.id) / 100) : '';
  $('account-name').value = t(form.name);
  $('account-balance').value = form.shownBalance;
  showError('account-error');
  draw();
  $('account-dialog').showModal();
}

function draw() {
  $('account-title').textContent = t(form.editing ? form.name : 'New account');
  $('account-remove').hidden = !form.editing;
  $('account-types').innerHTML = segments(
    'account-type',
    [
      ['cash', t('Cash')],
      ['bank', t('Bank or wallet app')],
      ['save', t('Savings')],
    ],
    form.type,
  );
}

function submit(event) {
  event.preventDefault();
  let name = $('account-name').value.trim();
  if (form.editing && name === t(form.name)) name = form.name;
  const balanceText = $('account-balance').value.trim();
  const wanted = balanceText ? parseNumber(balanceText) : 0;

  if (!name) return showError('account-error', 'Give the account a name.');
  const typed = name.toLowerCase();
  const taken = state.accounts.some(
    (a) =>
      !a.hidden && a.id !== form.id && [a.name, t(a.name)].some((n) => n.toLowerCase() === typed),
  );
  if (taken) return showError('account-error', 'You already have an account with this name.');
  if (Number.isNaN(wanted)) {
    return showError('account-error', 'Enter the balance as a number.');
  }
  if (!isSavings(form.id) && form.type === 'save' && !otherEveryday(form.id)) {
    return showError('account-error', 'Keep at least one account.');
  }

  const { id, type, order, shownBalance } = form;
  const change = balanceText === shownBalance ? 0 : toPaisa(wanted) - balanceOf(id);
  saveAndClose('account-dialog', 'account-error', () => {
    store.update((data) => {
      data.accounts[id] = { id, name, type, order, hidden: false };
      if (change) {
        const entry = correction(id, change);
        data.entries[entry.id] = entry;
      }
    });
    toast('Account saved');
  });
}

/** Whether another account is left that expenses can be paid from. */
const otherEveryday = (id) =>
  state.accounts.some((a) => !a.hidden && a.type !== 'save' && a.id !== id);

function remove() {
  const removed = account(form.id);
  if (balanceOf(removed.id)) {
    return showError(
      'account-error',
      'This account still has a balance. Transfer it or set it to 0 first.',
    );
  }
  if (state.salary?.on && state.salary.account === removed.id) {
    return showError('account-error', 'Your salary goes into this account. Change that first.');
  }
  if (!isSavings(removed.id) && !otherEveryday(removed.id)) {
    return showError('account-error', 'Keep at least one account.');
  }
  const put = (hidden) =>
    store.update((data) => void (data.accounts[removed.id] = { ...removed, hidden }));
  saveAndClose('account-dialog', 'account-error', () => {
    put(true);
    toast('Account removed', () => saveQuietly(() => put(false), 'Account restored'));
  });
}

// ---- First-time balances

let startIds = [];

function openStart() {
  startIds = state.accounts.filter((a) => !a.hidden).map((a) => a.id);
  $('start-inputs').innerHTML = startIds
    .map(
      (id) =>
        `<label>${esc(t(account(id).name))} (Rs)<input id="start-${esc(id)}" inputmode="decimal" autocomplete="off" placeholder="0"></label>`,
    )
    .join('');
  showError('start-error');
  $('start-dialog').showModal();
}

function submitStart(event) {
  event.preventDefault();
  // An empty box leaves that account as it is.
  const typed = startIds
    .map((id) => [id, $(`start-${id}`).value.trim()])
    .filter(([, text]) => text)
    .map(([id, text]) => [id, parseNumber(text)]);
  if (typed.some(([, amount]) => Number.isNaN(amount))) {
    return showError('start-error', 'Enter numbers only, such as 25000.');
  }
  if (!typed.some(([, amount]) => amount)) {
    return showError('start-error', 'Enter at least one amount.');
  }
  saveAndClose('start-dialog', 'start-error', () => {
    store.update((data) => {
      for (const [id, amount] of typed) {
        const change = toPaisa(amount) - balanceOf(id);
        if (!change) continue;
        const entry = correction(id, change);
        data.entries[entry.id] = entry;
      }
    });
    toast('Balances saved');
  });
}

export const accountActions = {
  'new-account': () => open(),
  'edit-account': (id) => open(account(id)),
  'account-type': (type) => {
    form.type = type;
    draw();
  },
  'remove-account': remove,
  start: openStart,
};

export function setUpAccountForms() {
  $('account-form').addEventListener('submit', submit);
  $('start-form').addEventListener('submit', submitStart);
}
