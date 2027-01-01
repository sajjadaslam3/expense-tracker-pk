import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createBackup, readBackup } from '../js/backup.js';
import { createStore, memoryStorage, STORAGE_KEY } from '../js/store.js';

const expense = {
  id: 'one',
  kind: 'expense',
  amount: 250,
  account: 'cash',
  category: 'bills',
  date: '2030-01-10',
  month: '2030-01',
  note: 'Water',
  at: 1,
};

test('saved data is there after a reload', () => {
  const storage = memoryStorage();
  createStore(storage).update((data) => void (data.entries.one = expense));
  assert.deepEqual(createStore(storage).read().entries, { one: expense });
});

test('a failed change saves nothing', () => {
  const store = createStore(memoryStorage());
  assert.throws(() =>
    store.update((data) => {
      data.entries.one = expense;
      throw new Error('stop');
    }),
  );
  assert.deepEqual(store.read().entries, {});
});

test('full storage and unreadable data are reported, not overwritten', () => {
  const full = memoryStorage();
  full.setItem = () => {
    throw Object.assign(new Error(), { name: 'QuotaExceededError' });
  };
  assert.throws(() => createStore(full).update(() => {}), { code: 'full' });

  const broken = memoryStorage();
  broken.setItem(STORAGE_KEY, '{oops');
  assert.throws(() => createStore(broken).update(() => {}), { code: 'unreadable' });
  assert.equal(broken.getItem(STORAGE_KEY), '{oops');
});

test('a backup restores to the same data', () => {
  const store = createStore(memoryStorage());
  store.update((data) => {
    data.entries.one = expense;
    data.accounts.wallet = { id: 'wallet', name: 'Wallet', type: 'bank', order: 9, hidden: false };
    data.salary = { on: true, amount: 100, day: 5, account: 'wallet', next: '2030-02' };
  });
  const backup = readBackup(createBackup(store.read(), '2030-01-11'));
  assert.equal(backup.savedOn, '2030-01-11');
  assert.deepEqual(backup.data, store.read());
});

test('files from elsewhere are refused and bad entries are dropped', () => {
  assert.equal(readBackup('not json'), null);
  assert.equal(readBackup('{"app":"something-else","version":1,"data":{}}'), null);

  const entries = {
    ok: { ...expense, id: 'ok', extra: 'dropped' },
    html: { ...expense, id: '"><img src=x>' },
    amount: { ...expense, id: 'amount', amount: '250' },
    date: { ...expense, id: 'date', date: '10 January' },
  };
  const { data } = readBackup(createBackup({ entries }, '2030-01-11'));
  assert.deepEqual(data.entries, { ok: { ...expense, id: 'ok' } });
});
