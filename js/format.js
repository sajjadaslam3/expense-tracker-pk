// Dates, months and money. Days are 'YYYY-MM-DD' and months are 'YYYY-MM',
// always in the user's own time zone.

const two = (n) => String(n).padStart(2, '0');

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export const thisMonth = () => today().slice(0, 7);

/** The month `n` months after `month` (before it when n is negative). */
export function shiftMonth(month, n) {
  const [year, number] = month.split('-').map(Number);
  const d = new Date(year, number - 1 + n, 1);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
}

/** The given day in a month, or the month's last day when it is shorter. */
export function dayInMonth(month, day) {
  const [year, number] = month.split('-').map(Number);
  const last = new Date(year, number, 0).getDate();
  return `${month}-${two(Math.min(day, last))}`;
}

export function monthName(month, options = { month: 'long', year: 'numeric' }) {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString('en-GB', options);
}

export function dayName(date, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', options);
}

// Sums are done in whole paisa, so 0.1 + 0.2 never turns into 0.30000000000000004.
export const toPaisa = (rupees) => Math.round((Number(rupees) || 0) * 100);

export function money(paisa) {
  const amount = (Math.abs(paisa) / 100).toLocaleString('en-US', {
    minimumFractionDigits: paisa % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${paisa < 0 ? '-' : ''}Rs ${amount}`;
}

/** A short amount for chart labels, such as 950, 4.2k, 38k or 1.5M. */
export function shortMoney(paisa) {
  const n = paisa / 100;
  if (n >= 1e7) return `${Math.round(n / 1e6)}M`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
}

/** Reads a typed amount such as "1,200", "Rs 500" or "12.5". NaN when it is not one. */
export function parseNumber(text) {
  const digits = String(text).replace(/[,\s]|rs\.?/gi, '');
  const valid = /^-?(\d+\.?\d*|\.\d+)$/.test(digits) && Math.abs(Number(digits)) < 1e10;
  return valid ? toPaisa(digits) / 100 : NaN;
}

export const oneDecimal = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
