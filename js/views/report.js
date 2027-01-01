// The Report page: spending, fuel average and savings over 3, 6 or 12 months.

import { fuelLog, fuelTrips, total, totalsByCategory } from '../calc.js';
import { dayName, money, monthName, oneDecimal, shortMoney } from '../format.js';
import { t } from '../i18n.js';
import { icon } from '../icons.js';
import { account, category, reportMonths, savedIn, state } from '../state.js';
import { $, esc, segments } from '../ui.js';
import { categoryBars } from './parts.js';

const CHART_HEIGHT = 205;
const nothing = () => `<p class="mute">${t('Nothing to show yet.')}</p>`;
const inMonth = (entries, month) => entries.filter((e) => e.month === month);

function drawControls(expenses) {
  $('report-range').innerHTML = segments(
    'report-range',
    [3, 6, 12].map((n) => [n, t('{0} months', n)]),
    state.reportMonths,
  );
  const select = $('report-category');
  select.innerHTML =
    `<option value="">${t('All categories')}</option>` +
    state.categories
      .filter((c) => !c.hidden || expenses.some((e) => e.category === c.id))
      .map((c) => `<option value="${esc(c.id)}">${esc(t(c.name))}</option>`)
      .join('');
  select.value = state.reportCategory;
  if (select.selectedIndex < 0) select.value = state.reportCategory = '';
}

/** The sentence at the top, and the chart that backs it up. */
function drawFinding(months, entries, categoryRows) {
  const spent = total(entries);
  const perMonth = months.map((month) => total(inMonth(entries, month)));
  const max = Math.max(1, ...perMonth);
  const highest = perMonth.indexOf(max);
  const name = state.reportCategory && t(category(state.reportCategory).name);
  const count = state.reportMonths;

  if (spent) {
    $('finding').textContent = t(
      name ? 'You spent {0} on {2} in {1} months' : 'You spent {0} in {1} months',
      money(spent).replace(' ', '\u00a0'),
      count,
      name,
    );
    // The average leaves out the months before the first entry.
    const firstMonth = state.entries.reduce((a, e) => (e.month < a ? e.month : a), months.at(-1));
    const used = months.filter((month) => month >= firstMonth);
    const average = money(Math.round(spent / used.length / 100) * 100);
    const details = [
      used.length < count
        ? t('About {0} a month since {1}.', average, monthName(used[0]))
        : t('About {0} a month.', average),
      t('Highest month: {0}.', monthName(months[highest])),
    ];
    if (!name) {
      const [topId, topSpent] = categoryRows[0];
      const share = Math.round((topSpent / spent) * 100);
      details.push(t('Biggest category: {0}, {1}%.', t(category(topId).name), share));
    }
    $('finding-detail').textContent = details.join(' ');
  } else {
    $('finding').textContent = t(
      name ? 'No spending on {1} in the last {0} months' : 'No spending in the last {0} months',
      count,
      name,
    );
    $('finding-detail').textContent = t('Add expenses and this report fills itself.');
  }

  $('chart').innerHTML = months
    .map((month, i) => {
      const label = `${monthName(month)}: ${money(perMonth[i])}`;
      return `
        <button data-act="open-month" data-id="${month}" class="${i === highest && spent ? 'top1' : ''}" aria-label="${label}" title="${label}">
          <span>${perMonth[i] ? shortMoney(perMonth[i]) : ''}</span>
          <i style="height:${(perMonth[i] / max) * CHART_HEIGHT}px"></i>
        </button>`;
    })
    .join('');
  const length = count > 6 ? 'narrow' : 'short';
  $('chart-labels').innerHTML = months
    .map((month) => `<span>${monthName(month, { month: length })}</span>`)
    .join('');
}

function drawCashSplit(entries) {
  const spent = total(entries);
  if (!spent) {
    $('cash-split').innerHTML = nothing();
    return;
  }
  const cash = total(entries.filter((e) => account(e.account).type === 'cash'));
  const parts = [
    ['cash', 'Cash', cash],
    ['bank', 'Bank', spent - cash],
  ];
  const percent = (paisa) => (paisa / spent) * 100;
  $('cash-split').innerHTML = `
    <div class="split">
      ${parts.map(([, , paisa]) => `<i style="width:${percent(paisa)}%" ${paisa ? '' : 'hidden'}></i>`).join('')}
    </div>
    <div class="key">
      ${parts
        .map(
          ([type, name, paisa]) =>
            `<span style="--k:var(--${type})">${t(name)} ${money(paisa)} (${Math.round(percent(paisa))}%)</span>`,
        )
        .join('')}
    </div>`;
}

function fuelSection(c, months) {
  const heading = `<h2 class="space-l">${esc(t('{0} average', t(c.name)))}</h2>`;
  const trips = fuelTrips(state.entries, c.id).filter((trip) => months.includes(trip.month));
  if (!trips.length) {
    const hasReading = fuelLog(state.entries, c.id).some((e) => e.meter);
    const hint = hasReading
      ? 'One more fill with a meter reading and the average appears here.'
      : 'Add litres and the meter reading when you enter petrol. The average appears after two readings.';
    return `${heading}<p class="mute space-s">${t(hint)}</p>`;
  }

  const add = (list, key) => list.reduce((sum, trip) => sum + trip[key], 0);
  const km = add(trips, 'km');
  const withLitres = trips.filter((trip) => trip.litres);
  const litres = add(withLitres, 'litres');
  const facts = [
    [
      'Average',
      litres
        ? t('{0} km per litre', oneDecimal(add(withLitres, 'km') / litres))
        : t('Litres missing'),
    ],
    ['Cost per km', money(Math.round(add(trips, 'cost') / km))],
    ['Distance', `${oneDecimal(km)} km`],
    ['Fuel used', litres ? `${oneDecimal(litres)} L` : '-'],
  ];
  const rows = trips
    .slice(-12)
    .reverse()
    .map(
      (trip) => `
        <tr>
          <th>${dayName(trip.date)}</th>
          <td>${oneDecimal(trip.km)}</td>
          <td>${trip.litres ? oneDecimal(trip.litres) : '-'}</td>
          <td>${trip.litres ? oneDecimal(trip.km / trip.litres) : '-'}</td>
          <td>${oneDecimal(trip.cost / 100 / trip.km)}</td>
        </tr>`,
    );
  return `
    ${heading}
    <div class="fuel">${facts.map(([name, value]) => `<div><span>${t(name)}</span><b>${value}</b></div>`).join('')}</div>
    <div class="scroll">
      <table>
        <thead><tr>${['Date', 'km', 'Litres', 'km per litre', 'Rs per km'].map((name) => `<th>${t(name)}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>
    <p class="mute space-s">${t('Most accurate when you fill the tank to the same level each time.')}</p>`;
}

function drawFuel(months) {
  $('fuel').innerHTML = state.categories
    .filter((c) => c.icon === 'fuel' && (!c.hidden || fuelLog(state.entries, c.id).length))
    .map((c) => fuelSection(c, months))
    .join('');
}

function drawSavings(entries) {
  const pots = state.accounts
    .filter((a) => a.type === 'save')
    .map((a) => [a, savedIn(entries, a.id)])
    .filter(([, paisa]) => paisa);
  const max = Math.max(1, ...pots.map(([, paisa]) => paisa));

  $('savings-finding').textContent = pots.length
    ? t('You saved {0} in {1} months', money(savedIn(entries)), state.reportMonths)
    : t('No savings in the last {0} months', state.reportMonths);
  $('savings-bars').innerHTML = pots
    .map(
      ([a, paisa]) => `
        <div class="bar">
          <span class="tile" style="--k:var(--save)">${icon('piggy-bank')}</span>
          <span>
            <span class="row"><span>${esc(t(a.name))}</span><span class="num">${money(paisa)}</span></span>
            <span class="track" style="--k:var(--save)"><i style="width:${(Math.max(0, paisa) / max) * 100}%"></i></span>
          </span>
        </div>`,
    )
    .join('');
}

function drawTable(months, entries, expenses, categoryRows) {
  const number = (paisa) => (paisa / 100).toLocaleString('en-US');
  const cells = (values) => values.map((paisa) => `<td>${number(paisa)}</td>`).join('');
  const row = (name, list) =>
    `<tr><th>${name}</th>${cells(months.map((month) => total(inMonth(list, month))))}<td><b>${number(total(list))}</b></td></tr>`;

  $('report-table').innerHTML = `
    <thead>
      <tr><th>Rs</th>${months.map((month) => `<th>${monthName(month, { month: 'short', year: '2-digit' })}</th>`).join('')}<th>${t('Total')}</th></tr>
    </thead>
    <tbody>
      ${categoryRows
        .map(([id]) =>
          row(
            esc(t(category(id).name)),
            expenses.filter((e) => e.category === id),
          ),
        )
        .join('')}
    </tbody>
    <tfoot>
      ${row(t('All spending'), expenses)}
      <tr><th>${t('Saved')}</th>${cells([...months.map((month) => savedIn(inMonth(entries, month))), savedIn(entries)])}</tr>
    </tfoot>`;
}

export function drawReport() {
  const months = reportMonths();
  const entries = state.entries.filter((e) => months.includes(e.month));
  const expenses = entries.filter((e) => e.kind === 'expense');
  const categoryRows = totalsByCategory(expenses);

  drawControls(expenses); // may clear state.reportCategory, so it comes first
  const shown = state.reportCategory
    ? expenses.filter((e) => e.category === state.reportCategory)
    : expenses;

  drawFinding(months, shown, categoryRows);
  $('report-categories').innerHTML = categoryRows.length
    ? categoryBars(categoryRows, categoryRows[0][1])
    : nothing();
  drawCashSplit(shown);
  drawFuel(months);
  drawSavings(entries);
  drawTable(months, entries, expenses, categoryRows);
}
