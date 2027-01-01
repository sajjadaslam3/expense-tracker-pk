// Entries as a CSV file that opens in Excel or Google Sheets.

import { account, category } from './state.js';
import { entryTitle } from './views/month.js';

const HEADINGS = [
  'Month',
  'Date',
  'Type',
  'Category',
  'Account',
  'To account',
  'Amount Rs',
  'Note',
  'Litres',
  'Meter km',
];

function cell(value) {
  let text = String(value ?? '');
  // A leading = + - or @ would make a spreadsheet run the text as a formula.
  if (/^[=+@\-\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(entries) {
  const rows = entries
    .toSorted((a, b) => a.date.localeCompare(b.date) || a.at - b.at)
    .map((e) => [
      e.month,
      e.date,
      e.kind === 'expense' ? 'Expense' : entryTitle(e),
      e.kind === 'expense' ? category(e.category).name : '',
      account(e.account).name,
      e.to ? account(e.to).name : '',
      e.amount,
      e.note,
      e.litres,
      e.meter,
    ]);
  // The first character tells Excel that the file is UTF-8.
  return '\ufeff' + [HEADINGS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}
