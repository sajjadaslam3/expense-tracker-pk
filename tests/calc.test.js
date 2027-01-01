import assert from 'node:assert/strict';
import { test } from 'node:test';

import { balance, fuelTrips, salaryDue, savedAmount, totalsByCategory } from '../js/calc.js';

let count = 0;
const entry = (fields) => ({
  id: `e${++count}`,
  account: 'cash',
  date: '2030-01-10',
  month: '2030-01',
  note: '',
  at: count,
  ...fields,
});
const isSavings = (id) => id.startsWith('save');

test('balance follows expenses, income, transfers and corrections', () => {
  const entries = [
    entry({ kind: 'adjust', account: 'bank', amount: 1000 }),
    entry({ kind: 'income', account: 'bank', amount: 500.5 }),
    entry({ kind: 'transfer', account: 'bank', to: 'cash', amount: 300 }),
    entry({ kind: 'expense', amount: 120.25, category: 'bills' }),
  ];
  assert.equal(balance(entries, 'bank'), 120050);
  assert.equal(balance(entries, 'cash'), 17975);
  assert.equal(balance(entries, 'cash', entries[3].id), 30000);
});

test('small amounts add up exactly', () => {
  const entries = [0.1, 0.2].map((amount) => entry({ kind: 'income', amount }));
  assert.equal(balance(entries, 'cash'), 30);
});

test('category totals come largest first', () => {
  const entries = [
    entry({ kind: 'expense', category: 'a', amount: 5 }),
    entry({ kind: 'expense', category: 'b', amount: 9 }),
    entry({ kind: 'expense', category: 'a', amount: 6 }),
  ];
  assert.deepEqual(totalsByCategory(entries), [
    ['a', 1100],
    ['b', 900],
  ]);
});

test('savings count money in and out, but not moves between savings', () => {
  const entries = [
    entry({ kind: 'transfer', account: 'cash', to: 'save-a', amount: 100 }),
    entry({ kind: 'transfer', account: 'save-a', to: 'cash', amount: 30 }),
    entry({ kind: 'transfer', account: 'save-a', to: 'save-b', amount: 50 }),
    entry({ kind: 'expense', amount: 10, category: 'bills' }),
  ];
  assert.equal(savedAmount(entries, isSavings), 7000);
  assert.equal(savedAmount(entries, isSavings, 'save-b'), 0);
});

test('a fuel trip uses what was bought after the last reading', () => {
  const fuel = (day, fields) =>
    entry({ kind: 'expense', category: 'petrol', date: `2030-01-${day}`, amount: 1000, ...fields });
  const trips = fuelTrips(
    [
      fuel('20', { litres: 5, meter: 1500 }),
      fuel('01', { litres: 10, meter: 1000 }),
      fuel('10', { litres: 5 }),
      fuel('25', { meter: 1600 }),
    ],
    'petrol',
  );
  assert.deepEqual(
    trips.map((t) => [t.km, t.litres, t.cost]),
    [
      [500, 10, 200000],
      [100, 0, 100000],
    ],
  );
});

const salary = { on: true, amount: 500, day: 31, account: 'bank', next: '2030-01' };

test('salary is added for every month that is due, on the last day of short months', () => {
  const { due, next } = salaryDue(salary, [], '2030-03-30');
  assert.deepEqual(
    due.map((e) => e.date),
    ['2030-01-31', '2030-02-28'],
  );
  assert.equal(next, '2030-03');
});

test('salary is never added twice, and not at all when it is off', () => {
  const again = salaryDue(salary, [{ id: 'salary-2030-01' }], '2030-01-31');
  assert.deepEqual([again.due.length, again.next], [0, '2030-02']);
  assert.equal(salaryDue({ ...salary, on: false }, [], '2030-05-01').due.length, 0);
  assert.equal(salaryDue(null, [], '2030-05-01').due.length, 0);
});
