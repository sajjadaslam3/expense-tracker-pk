// Small helpers shared by the views and the forms.

import { ACCOUNT_TYPES, COLOURS } from './config.js';
import { t } from './i18n.js';
import { icon } from './icons.js';

export const $ = (id) => document.getElementById(id);

/** Makes text safe to place inside HTML. Use it for anything the user typed. */
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const colourStyle = (colour) => `--k:${COLOURS[colour] || COLOURS[5]}`;

export const tile = ({ icon: name, colour }) =>
  `<span class="tile" style="${colourStyle(colour)}">${icon(name)}</span>`;

export const accountTile = ({ type }) =>
  `<span class="tile" style="--k:var(--${type})">${icon(ACCOUNT_TYPES[type].icon)}</span>`;

/** A row of buttons where one is chosen. `options` is a list of [value, label]. */
export const segments = (action, options, chosen) =>
  options
    .map(
      ([value, label]) =>
        `<button type="button" data-act="${action}" data-id="${value}" aria-pressed="${value === chosen}">${label}</button>`,
    )
    .join('');

export const accountChips = (action, accounts, chosenId) =>
  accounts
    .map(
      (a) =>
        `<button type="button" data-act="${action}" data-id="${esc(a.id)}" aria-pressed="${a.id === chosenId}">${accountTile(a)}${esc(t(a.name))}</button>`,
    )
    .join('');

let toastTimer;
let undoAction;

/** Shows a short message, with an Undo button when `undo` is given. */
export function toast(message, undo) {
  clearTimeout(toastTimer);
  undoAction = undo;
  const button = undo ? `<button data-act="undo">${t('Undo')}</button>` : '';
  $('toast').innerHTML = `<span>${esc(t(message))}</span>${button}`;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), undo ? 8000 : 4000);
}

export function runUndo() {
  $('toast').hidden = true;
  undoAction?.();
}

/** Shows an error inside a form, or clears it when there is no message. */
export function showError(id, message = '') {
  const element = $(id);
  element.textContent = message && t(message);
  element.hidden = !message;
  if (message) element.scrollIntoView({ block: 'nearest' });
}

const STORE_MESSAGES = {
  full: 'Storage is full. Delete some old entries first.',
  blocked:
    'This browser is blocking storage, so nothing can be saved. Turn off private mode or allow site data.',
  unreadable:
    'The saved data in this browser cannot be read. Restore a backup from the Accounts page.',
};

export const storeMessage = (error) => STORE_MESSAGES[error?.code] || 'Could not save. Try again.';

/** Saves from a form. The form closes only if saving worked. */
export function saveAndClose(dialogId, errorId, job) {
  try {
    job();
  } catch (error) {
    showError(errorId, storeMessage(error));
    return;
  }
  showError(errorId);
  $(dialogId).close();
}

/** Saves without a form, and reports the result in a toast. */
export function saveQuietly(job, message, undo) {
  try {
    job();
    if (message) toast(message, undo);
  } catch (error) {
    toast(storeMessage(error));
  }
}

export function download(filename, type, content) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
