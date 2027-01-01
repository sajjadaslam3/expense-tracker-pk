// Saving files: a backup that can be restored, and a CSV for spreadsheets.

import { createBackup, readBackup } from '../backup.js';
import { toCsv } from '../csv.js';
import { today } from '../format.js';
import { t } from '../i18n.js';
import { reportMonths, state, store } from '../state.js';
import { $, download, saveAndClose, saveQuietly, showError, toast } from '../ui.js';
import { longDay } from '../views/accounts.js';

let chosen = null;

function saveBackup() {
  saveQuietly(() => {
    const date = today();
    store.update((data) => void (data.prefs.lastBackup = date));
    download(`expenses-backup-${date}.json`, 'application/json', createBackup(store.read(), date));
  }, 'Backup file downloaded');
}

async function openBackup() {
  const input = $('backup-file');
  const file = input.files[0];
  if (!file) return;
  chosen = readBackup(await file.text().catch(() => ''));
  input.value = ''; // so that the same file can be chosen again
  if (!chosen) {
    toast('This is not a backup file from this app.');
    return;
  }
  const count = Object.keys(chosen.data.entries).length;
  $('restore-file').textContent = t(
    'Entries in this file: {0}. Saved on {1}.',
    count,
    chosen.savedOn ? longDay(chosen.savedOn) : '-',
  );
  $('restore-replaces').textContent = t(
    'It replaces everything in this browser: {0} entries.',
    state.entries.length,
  );
  showError('restore-error');
  $('restore-dialog').showModal();
}

function submit(event) {
  event.preventDefault();
  let previous = null;
  try {
    previous = store.read();
  } catch {
    // Restoring is also the way out when the saved data cannot be read.
  }
  const { data } = chosen;
  data.prefs.language = state.prefs.language;
  saveAndClose('restore-dialog', 'restore-error', () => {
    store.replace(data);
    const undo = () => saveQuietly(() => store.replace(previous), 'Backup undone');
    toast('Backup restored', previous && undo);
  });
}

function saveCsv() {
  const months = reportMonths();
  const entries = state.entries.filter((e) => months.includes(e.month));
  download(`expenses-${months[0]}-to-${months.at(-1)}.csv`, 'text/csv', toCsv(entries));
}

export const backupActions = {
  backup: saveBackup,
  'choose-backup': () => $('backup-file').click(),
  csv: saveCsv,
};

export function setUpBackup() {
  $('backup-file').addEventListener('change', openBackup);
  $('restore-form').addEventListener('submit', submit);
}
