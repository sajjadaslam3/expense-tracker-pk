// Draws the parts every page shares, then the page that is open.

import { ACCOUNT_TYPES } from '../config.js';
import { money } from '../format.js';
import { currentLanguage, t } from '../i18n.js';
import { icon } from '../icons.js';
import { balanceOf, liveAccounts, state } from '../state.js';
import { $, esc } from '../ui.js';
import { drawAccounts } from './accounts.js';
import { drawMonth } from './month.js';
import { drawReport } from './report.js';

const VIEWS = {
  month: { title: 'My expenses', draw: drawMonth },
  report: { title: 'Report', draw: drawReport },
  accounts: { title: 'Accounts', draw: drawAccounts },
};

export const isView = (name) => Object.hasOwn(VIEWS, name);

function drawBalances() {
  const accounts = liveAccounts();
  const ofType = (type) => accounts.filter((a) => a.type === type);
  const sum = (list) => list.reduce((paisa, a) => paisa + balanceOf(a.id), 0);
  const savings = sum(ofType('save'));

  $('total').textContent = money(sum(accounts) - savings);
  $('total-savings').textContent = savings ? t('With savings: {0}', money(sum(accounts))) : '';
  $('purses').innerHTML = Object.entries(ACCOUNT_TYPES)
    .map(([type, { label, icon: name }]) => {
      const list = ofType(type);
      const text = (a) =>
        list.length > 1
          ? `<span>${esc(t(a.name))}</span><span class="num">${money(balanceOf(a.id))}</span>`
          : `<span>${t('Update balance')}</span>`;
      return `
        <div class="purse ${type}">
          <div>${icon(name)}${t(label)}</div>
          <b class="num">${money(sum(list))}</b>
          ${list.map((a) => `<button data-act="edit-account" data-id="${esc(a.id)}">${text(a)}</button>`).join('')}
        </div>`;
    })
    .join('');
}

export function render() {
  document.body.dataset.view = state.view;
  $('page-title').textContent = t(VIEWS[state.view].title);
  $('language').textContent = currentLanguage() === 'ur' ? 'English' : 'Roman Urdu';
  for (const name of Object.keys(VIEWS)) $(`view-${name}`).hidden = name !== state.view;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === `#${state.view}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  drawBalances();
  VIEWS[state.view].draw();
}
