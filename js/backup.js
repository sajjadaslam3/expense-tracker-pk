// Backup files: one JSON file with everything the app stores.

import { cleanData } from './model.js';

const APP = 'expense-tracker';
const VERSION = 1;

export function createBackup(data, savedOn) {
  return JSON.stringify({ app: APP, version: VERSION, savedOn, data }, null, 2);
}

/** Reads a backup file's text. Returns null when it is not one of ours. */
export function readBackup(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (file?.app !== APP || file.version !== VERSION || !file.data) return null;
  const savedOn = /^\d{4}-\d\d-\d\d$/.test(file.savedOn) ? file.savedOn : '';
  return { savedOn, data: cleanData(file.data) };
}
