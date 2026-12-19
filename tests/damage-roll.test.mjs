import { test } from 'node:test';
import assert from 'node:assert/strict';
import { damageRoll, damageTotal, preparedDamage } from '../src/dh/damage-roll.ts';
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
test('Smite doubles the rolled damage with Rage and is consumed only on a weapon hit', () => {
  const modes = {};
  const smite = 'domain-card/smite';
  const rage = 'domain-card/rage-up';
  const prepare = (weapon) => preparedDamage(weapon, (id) => modes[id], 3);
  const fists = 'fighter-strike';
  modes[smite] = 'smite';
  assert.deepEqual(prepare(fists), { smite: true, bonus: 0, consumed: [smite] });
  assert.deepEqual(prepare('linked/drakona').consumed, []);
  delete modes[smite];
  modes[rage] = 'rage';
  assert.deepEqual(prepare(fists), { smite: false, bonus: 6, consumed: [rage] });
  modes[smite] = 'smite';
  modes[rage] = 'rage2';
  const mixed = prepare(fists);
  assert.deepEqual(mixed, { smite: true, bonus: 12, consumed: [smite, rage] });
  assert.equal(damageTotal([5, 4], mixed.bonus + 2, mixed.smite), 46);
  for (const id of mixed.consumed) delete modes[id];
  const next = prepare(fists);
  assert.equal(damageTotal([5, 4], next.bonus + 2, next.smite), 11);
});
