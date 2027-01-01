// The monthly salary: its form, and adding it when its day comes.

import { salaryDue } from '../calc.js';
import { money, monthName, parseNumber, shiftMonth, thisMonth, today, toPaisa } from '../format.js';
import { t } from '../i18n.js';
import { account, state, store } from '../state.js';
import { $, accountChips, saveAndClose, saveQuietly, segments, showError, toast } from '../ui.js';

let form = {};

function open() {
  const everyday = state.accounts.filter((a) => !a.hidden && a.type !== 'save');
  form = state.salary
    ? { ...state.salary }
    : {
        on: true,
        amount: '',
        day: 1,
        account: (everyday.find((a) => a.type === 'bank') || everyday[0]).id,
        next: shiftMonth(thisMonth(), 1),
      };
  const month = thisMonth();
  const months = new Set([month, shiftMonth(month, 1), shiftMonth(month, 2), form.next]);

  $('salary-amount').value = form.amount || '';
  $('salary-day').innerHTML = Array.from(
    { length: 31 },
    (_, i) => `<option>${i + 1}</option>`,
  ).join('');
  $('salary-day').value = form.day;
  $('salary-next').innerHTML = [...months]
    .sort()
    .map((m) => `<option value="${m}">${monthName(m)}</option>`)
    .join('');
  $('salary-next').value = form.next;
  showError('salary-error');
  draw();
  $('salary-dialog').showModal();
}

function draw() {
  $('salary-on').innerHTML = segments(
    'salary-on',
    [
      ['on', t('On')],
      ['off', t('Off')],
    ],
    form.on ? 'on' : 'off',
  );
  $('salary-accounts').innerHTML = accountChips(
    'salary-account',
    state.accounts.filter((a) => (!a.hidden && a.type !== 'save') || a.id === form.account),
    form.account,
  );
}

function submit(event) {
  event.preventDefault();
  const amount = parseNumber($('salary-amount').value);
  if (form.on && !(amount > 0)) {
    return showError('salary-error', 'Enter an amount, such as 500.');
  }
  const salary = {
    on: form.on,
    amount: amount > 0 ? amount : 0,
    day: Number($('salary-day').value),
    account: form.account,
    next: $('salary-next').value,
  };
  saveAndClose('salary-dialog', 'salary-error', () => {
    store.update((data) => void (data.salary = salary));
    toast('Salary settings saved');
  });
  addDueSalary();
}

/** Adds every salary whose day has come. Safe to call at any time. */
export function addDueSalary() {
  const { due, next } = salaryDue(state.salary, state.entries, today());
  if (!state.salary || next === state.salary.next) return;
  saveQuietly(() => {
    const { amount, account: accountId } = state.salary;
    store.update((data) => {
      for (const entry of due) data.entries[entry.id] = entry;
      data.salary.next = next;
    });
    if (due.length) {
      const added = money(toPaisa(amount) * due.length);
      toast(t('Salary {0} added to {1}', added, t(account(accountId).name)));
    }
  });
}

export const salaryActions = {
  salary: open,
  'salary-on': (value) => {
    form.on = value === 'on';
    draw();
  },
  'salary-account': (id) => {
    form.account = id;
    draw();
  },
};

export function setUpSalaryForm() {
  $('salary-form').addEventListener('submit', submit);
}
