// Checks the shape of stored and restored data. Anything read from storage or
// from a backup file passes through here, so the rest of the app can trust it.

const isId = (v) => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,60}$/i.test(v);
const isDay = (v) =>
  typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
const isMonth = (v) => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isPositive = (v) => isNumber(v) && v > 0;
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const order = (v) => (isNumber(v) ? v : 0);

const KINDS = ['expense', 'income', 'transfer', 'adjust'];

export function cleanEntry(raw) {
  if (!isId(raw?.id) || !KINDS.includes(raw.kind) || !isId(raw.account)) return null;
  if (!isDay(raw.date) || !isMonth(raw.month)) return null;
  if (raw.kind === 'adjust' ? !isNumber(raw.amount) : !isPositive(raw.amount)) return null;

  const entry = {
    id: raw.id,
    kind: raw.kind,
    amount: raw.amount,
    account: raw.account,
    date: raw.date,
    month: raw.month,
    note: text(raw.note, 120),
    at: order(raw.at),
  };
  if (raw.kind === 'transfer') {
    if (!isId(raw.to)) return null;
    entry.to = raw.to;
  }
  if (raw.kind === 'income' && raw.salary === true) entry.salary = true;
  if (raw.kind === 'expense') {
    entry.category = isId(raw.category) ? raw.category : 'other';
    if (isPositive(raw.litres)) entry.litres = raw.litres;
    if (isPositive(raw.meter)) entry.meter = raw.meter;
  }
  return entry;
}

export function cleanCategory(raw) {
  const name = text(raw?.name, 30);
  if (!isId(raw?.id) || !name) return null;
  return {
    id: raw.id,
    name,
    icon: text(raw.icon, 40) || 'tag',
    colour: Number.isInteger(raw.colour) ? raw.colour : 5,
    order: order(raw.order),
    limit: isPositive(raw.limit) ? raw.limit : 0,
    hidden: raw.hidden === true,
  };
}

export function cleanAccount(raw) {
  const name = text(raw?.name, 30);
  if (!isId(raw?.id) || !name) return null;
  return {
    id: raw.id,
    name,
    type: ['cash', 'bank', 'save'].includes(raw.type) ? raw.type : 'bank',
    order: order(raw.order),
    hidden: raw.hidden === true,
  };
}

export function cleanSalary(raw) {
  if (!isMonth(raw?.next) || !isId(raw.account)) return null;
  return {
    on: raw.on === true,
    amount: isPositive(raw.amount) ? raw.amount : 0,
    day: Number.isInteger(raw.day) && raw.day >= 1 && raw.day <= 31 ? raw.day : 1,
    account: raw.account,
    next: raw.next,
  };
}

export function cleanPrefs(raw) {
  return {
    language: raw?.language === 'ur' ? 'ur' : 'en',
    lastAccount: isId(raw?.lastAccount) ? raw.lastAccount : '',
    lastBackup: isDay(raw?.lastBackup) ? raw.lastBackup : '',
  };
}

function cleanList(raw, clean) {
  const list = {};
  for (const item of Object.values(raw && typeof raw === 'object' ? raw : {})) {
    const good = clean(item);
    if (good) list[good.id] = good;
  }
  return list;
}

/** Everything the app stores, in one object. */
export function cleanData(raw) {
  return {
    entries: cleanList(raw?.entries, cleanEntry),
    categories: cleanList(raw?.categories, cleanCategory),
    accounts: cleanList(raw?.accounts, cleanAccount),
    salary: cleanSalary(raw?.salary),
    prefs: cleanPrefs(raw?.prefs),
  };
}
