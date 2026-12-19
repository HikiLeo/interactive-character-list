import { test } from 'node:test';
import assert from 'node:assert/strict';
import { damageRoll } from '../src/dh/damage-roll.ts';
import { comboDie } from '../src/dh/rules.ts';
test('Mastery repeats each die in a mixed expression, not the flat modifier', () => {
  const roll = damageRoll('d8 + d6 + 3', 2, '', (n) => n);
  assert.equal(roll.label, '2d8 + 2d6');
  assert.deepEqual(roll.roll(), [8, 8, 6, 6]);
  assert.equal(roll.flat, 3);
});
test('Powerful rolls one extra and drops the lowest', () => {
  const values = [2, 3, 5];
  const roll = damageRoll(
    'd8',
    2,
    'Мощное: При успешной атаке бросьте дополнительную кость урона и отбросьте результат с наименьшим значением.',
    () => values.shift(),
  );
  assert.deepEqual(roll.roll(), [3, 5]);
});
test('Combo follows advancement and subsequent undo', () => {
  const log = [
    { name: 'Кость комбо' },
    { name: 'Мастерство' },
    { name: 'Кость комбо' },
  ];
  assert.equal(comboDie(log), 8);
  assert.equal(comboDie(log.slice(0, -1)), 6);
  assert.equal(comboDie([]), 4);
});
