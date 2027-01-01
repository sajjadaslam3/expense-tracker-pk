// Starts the app and connects clicks, page addresses and storage to the rest.

import { demoData } from './demo.js';
import { shiftMonth, thisMonth } from './format.js';
import { accountActions, setUpAccountForms } from './forms/account.js';
import { backupActions, setUpBackup } from './forms/backup.js';
import { categoryActions, setUpCategoryForm } from './forms/category.js';
import { drawEntryForm, entryActions, setUpEntryForm } from './forms/entry.js';
import { addDueSalary, salaryActions, setUpSalaryForm } from './forms/salary.js';
import { collectPageText, currentLanguage, setLanguage, t } from './i18n.js';
import { icon } from './icons.js';
import { isDemo, loadState, state, store } from './state.js';
import { STORAGE_KEY } from './store.js';
import { $, runUndo, saveQuietly, storeMessage } from './ui.js';
import { drawEntries } from './views/month.js';
import { isView, render } from './views/render.js';

function drawNote(error) {
  const note = $('note');
  note.hidden = !error && !isDemo;
  note.textContent = error ? t(storeMessage(error)) : '';
  if (isDemo) {
    note.textContent = `${t('Demo with made-up data. Nothing you do here is saved.')} `;
    const link = Object.assign(document.createElement('a'), { href: location.pathname });
    link.textContent = t('Open the real app');
    note.append(link);
  }
}

/** Reads the store again and redraws everything. Runs after every save. */
function refresh() {
  let error;
  try {
    loadState();
  } catch (problem) {
    error = problem;
  }
  if (state.prefs.language !== currentLanguage()) setLanguage(state.prefs.language);
  drawNote(error);
  render();
  if ($('entry-dialog').open) drawEntryForm();
}

function showMonth(month) {
  state.month = month;
  render();
}

function switchLanguage() {
  const language = currentLanguage() === 'ur' ? 'en' : 'ur';
  saveQuietly(() => store.update((data) => void (data.prefs.language = language)));
}

// Every element with data-act="name" runs the action of that name when clicked,
// with its data-id as the first argument.
const actions = {
  ...entryActions,
  ...categoryActions,
  ...accountActions,
  ...salaryActions,
  ...backupActions,
  close: (_, button) => button.closest('dialog').close(),
  undo: runUndo,
  language: switchLanguage,
  'month-back': () => showMonth(shiftMonth(state.month, -1)),
  'month-forward': () => showMonth(shiftMonth(state.month, 1)),
  'month-now': () => showMonth(thisMonth()),
  'report-range': (months) => {
    state.reportMonths = Number(months);
    render();
  },
  'open-month': (month) => {
    state.month = month;
    location.hash = 'month';
  },
};

function onClick(event) {
  const button = event.target.closest('[data-act]');
  if (button) {
    const { act, id } = button.dataset;
    actions[act](id, button);
    // Redrawing replaces the button, so give the keyboard focus to its new copy.
    if (!button.isConnected && document.activeElement === document.body) {
      const copies = [...document.querySelectorAll(`[data-act="${act}"]`)];
      copies.find((copy) => copy.dataset.id === id)?.focus({ preventScroll: true });
    }
    return;
  }
  // A click on the backdrop closes a dialog, except the one with the most typing.
  const isBackdrop = event.target.tagName === 'DIALOG';
  if (isBackdrop && event.target.id !== 'entry-dialog') event.target.close();
}

function openViewFromAddress() {
  const name = location.hash.slice(1);
  state.view = isView(name) ? name : 'month';
  render();
}

function start() {
  for (const element of document.querySelectorAll('[data-icon]')) {
    element.insertAdjacentHTML('afterbegin', icon(element.dataset.icon));
  }
  $('note').className = '';
  $('note').textContent = '';
  collectPageText(document.body);

  setUpEntryForm();
  setUpCategoryForm();
  setUpAccountForms();
  setUpSalaryForm();
  setUpBackup();
  document.addEventListener('click', onClick);
  $('search').addEventListener('input', drawEntries);
  $('account-filter').addEventListener('change', drawEntries);
  $('report-category').addEventListener('change', () => {
    state.reportCategory = $('report-category').value;
    render();
  });

  if (isDemo) {
    store.replace(demoData());
    // Early in a month the demo would look empty, so open the month before.
    if (new Date().getDate() < 8) state.month = shiftMonth(thisMonth(), -1);
  }
  store.onChange(refresh);
  refresh();
  openViewFromAddress();
  addDueSalary();

  addEventListener('hashchange', () => {
    openViewFromAddress();
    scrollTo(0, 0);
  });
  // Another tab saved something.
  addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) addDueSalary();
  });
}

start();
