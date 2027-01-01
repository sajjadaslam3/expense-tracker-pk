// The Accounts page: accounts, salary, backup and categories.

import { ACCOUNT_TYPES } from '../config.js';
import { dayName, money, monthName, toPaisa } from '../format.js';
import { t } from '../i18n.js';
import { icon } from '../icons.js';
import { account, balanceOf, liveAccounts, state } from '../state.js';
import { $, accountTile, esc, tile } from '../ui.js';

export const longDay = (date) => dayName(date, { day: 'numeric', month: 'long', year: 'numeric' });

const row = (action, id, picture, name, detail, end) => `
  <button class="li" data-act="${action}" data-id="${esc(id)}">
    ${picture}
    <span><strong>${name}</strong>${detail ? `<span class="mute">${detail}</span>` : ''}</span>
    ${end}
  </button>`;

function drawSalary() {
  const salary = state.salary;
  let name = t(salary ? 'Off' : 'Not set up');
  let detail = '';
  if (salary?.on) {
    const into = t(account(salary.account).name);
    name = esc(t('{0} on day {1} into {2}', money(toPaisa(salary.amount)), salary.day, into));
    detail = t('Next: {0}', monthName(salary.next));
  }
  const picture = `<span class="tile" style="--k:var(--ink)">${icon('wallet')}</span>`;
  $('salary').innerHTML = row('salary', '', picture, name, detail, icon('pencil'));
}

function drawCategories() {
  const shown = state.categories.filter((c) => !c.hidden);
  const removed = state.categories.filter((c) => c.hidden);
  const limit = (c) => (c.limit ? t('{0} monthly limit', money(toPaisa(c.limit))) : t('No limit'));

  $('category-list').innerHTML =
    shown
      .map((c) => row('edit-category', c.id, tile(c), esc(t(c.name)), limit(c), icon('pencil')))
      .join('') +
    (removed.length ? `<h3 class="space-l">${t('Removed')}</h3>` : '') +
    removed
      .map((c) =>
        row('restore-category', c.id, tile(c), esc(t(c.name)), '', `<span>${t('Restore')}</span>`),
      )
      .join('');
}

export function drawAccounts() {
  $('account-list').innerHTML = liveAccounts()
    .map((a) =>
      row(
        'edit-account',
        a.id,
        accountTile(a),
        esc(t(a.name)),
        t(ACCOUNT_TYPES[a.type].label),
        `<b class="num">${money(balanceOf(a.id))}</b>`,
      ),
    )
    .join('');
  drawSalary();
  drawCategories();
  const { lastBackup } = state.prefs;
  $('last-backup').textContent = lastBackup
    ? t('Last backup: {0}', longDay(lastBackup))
    : t('No backup yet');
}
