// What the app is showing right now, plus the one store it reads from.

import { balance, savedAmount } from './calc.js';
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES } from './config.js';
import { shiftMonth, thisMonth } from './format.js';
import { createStore, memoryStorage } from './store.js';

export const isDemo = new URLSearchParams(location.search).has('demo');

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    // Some browsers throw here when site data is blocked. The store reports it.
    const blocked = () => {
      throw new Error('blocked');
    };
    return { getItem: blocked, setItem: blocked };
  }
}

export const store = createStore(isDemo ? memoryStorage() : browserStorage());

export const state = {
  entries: [],
  categories: DEFAULT_CATEGORIES,
  accounts: DEFAULT_ACCOUNTS,
  salary: null,
  prefs: { language: 'en', lastAccount: '', lastBackup: '' },
  view: 'month',
  month: thisMonth(),
  reportMonths: 6,
  reportCategory: '',
};

// Only changed defaults are stored, so new defaults reach existing users too.
function withDefaults(defaults, stored) {
  const merged = new Map(defaults.map((item) => [item.id, item]));
  for (const item of Object.values(stored)) merged.set(item.id, item);
  return [...merged.values()].sort((a, b) => a.order - b.order);
}

export function loadState() {
  const data = store.read();
  state.entries = Object.values(data.entries);
  state.categories = withDefaults(DEFAULT_CATEGORIES, data.categories);
  state.accounts = withDefaults(DEFAULT_ACCOUNTS, data.accounts);
  state.salary = data.salary;
  state.prefs = data.prefs;
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const category = (id) =>
  state.categories.find((c) => c.id === id) || { id, name: 'Other', icon: 'tag', colour: 5 };

export const account = (id) =>
  state.accounts.find((a) => a.id === id) || { id, name: 'Account', type: 'bank' };

export const isSavings = (id) => account(id).type === 'save';
export const isFuel = (categoryId) => category(categoryId).icon === 'fuel';

export const balanceOf = (accountId, skipId) => balance(state.entries, accountId, skipId);
export const savedIn = (entries, accountId) => savedAmount(entries, isSavings, accountId);

/** Accounts to show: all that are not removed, plus removed ones that still hold money. */
export const liveAccounts = () => state.accounts.filter((a) => !a.hidden || balanceOf(a.id));

/** The months the report covers, oldest first. */
export const reportMonths = () =>
  Array.from({ length: state.reportMonths }, (_, i) =>
    shiftMonth(thisMonth(), i - state.reportMonths + 1),
  );
