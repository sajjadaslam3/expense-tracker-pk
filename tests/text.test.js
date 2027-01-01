import assert from 'node:assert/strict';
import { test } from 'node:test';

import { money, parseNumber, shiftMonth, shortMoney } from '../js/format.js';
import { ROMAN_URDU } from '../js/translations.js';

test('typed amounts are read, and anything else is refused', () => {
  assert.equal(parseNumber('Rs 1,250.50'), 1250.5);
  assert.equal(parseNumber('-40'), -40);
  for (const wrong of ['', 'abc', '1.2.3', '12 rupees', '1e5']) {
    assert.ok(Number.isNaN(parseNumber(wrong)), wrong);
  }
});

test('money and months are written the same way everywhere', () => {
  assert.equal(money(-123456789), '-Rs 1,234,567.89');
  assert.equal(money(50000), 'Rs 500');
  assert.deepEqual([95000, 420000, 3800000, 150000000].map(shortMoney), [
    '950',
    '4.2k',
    '38k',
    '1.5M',
  ]);
  assert.equal(shiftMonth('2030-01', -1), '2029-12');
});

test('translations use the same placeholders as the English text', () => {
  const placeholders = (text) => (text.match(/\{\d\}/g) || []).sort();
  for (const [english, urdu] of Object.entries(ROMAN_URDU)) {
    assert.deepEqual(placeholders(urdu), placeholders(english), english);
  }
});
