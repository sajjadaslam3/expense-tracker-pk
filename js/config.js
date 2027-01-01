// What a new user starts with. Edit this file to change the defaults.

export const COLOURS = [
  '#d84a73',
  '#d9702a',
  '#00877a',
  '#b98300',
  '#3f7ae0',
  '#7a63d2',
  '#3f9b46',
  '#cf4740',
];

// Icons offered in the category form.
export const CATEGORY_ICONS = [
  'fuel',
  'cat',
  'pill',
  'shopping-basket',
  'receipt',
  'utensils',
  'bus',
  'shopping-bag',
  'smartphone',
  'house',
  'graduation-cap',
  'heart',
  'gift',
  'shirt',
  'wrench',
  'baby',
  'plane',
  'dumbbell',
  'users',
  'zap',
  'tag',
];

// `colour` is a position in COLOURS. A category with the fuel icon also asks
// for litres and a meter reading.
export const DEFAULT_CATEGORIES = [
  { id: 'petrol', name: 'Petrol', icon: 'fuel', colour: 1 },
  { id: 'groceries', name: 'Groceries', icon: 'shopping-basket', colour: 6 },
  { id: 'bills', name: 'Bills', icon: 'zap', colour: 3 },
  { id: 'eating-out', name: 'Eating out', icon: 'utensils', colour: 0 },
  { id: 'medicine', name: 'Medicine', icon: 'pill', colour: 7 },
  { id: 'mobile', name: 'Mobile and internet', icon: 'smartphone', colour: 4 },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', colour: 2 },
  { id: 'pets', name: 'Pets', icon: 'cat', colour: 5 },
  { id: 'other', name: 'Other', icon: 'tag', colour: 5 },
].map((category, order) => ({ ...category, order }));

export const DEFAULT_ACCOUNTS = [
  { id: 'cash', name: 'Cash in hand', type: 'cash' },
  { id: 'bank', name: 'Bank', type: 'bank' },
  { id: 'jazzcash', name: 'JazzCash', type: 'bank' },
  { id: 'save-bond', name: 'Prize bonds', type: 'save' },
  { id: 'save-cash', name: 'Saved cash', type: 'save' },
  { id: 'save-bank', name: 'Bank savings', type: 'save' },
].map((account, order) => ({ ...account, order }));

export const ACCOUNT_TYPES = {
  cash: { label: 'Cash', icon: 'banknote' },
  bank: { label: 'Bank', icon: 'landmark' },
  save: { label: 'Savings', icon: 'piggy-bank' },
};
