import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../src/dh/model.ts';
import { undoPlan, remaining } from '../src/dh/history.ts';
function fixture() {
  const hero = fresh();
  hero.values.Уровень = '3';
  hero.cards = ['original', 'a', 'b'];
  hero.vault = ['a'];
  hero.advances = [
    { level: 2, name: 'Новый уровень', cost: 0 },
    { level: 2, name: 'Карта домена', cost: 1, ids: ['a'] },
    { level: 2, name: 'Уклонение', cost: 1 },
    { level: 3, name: 'Новый уровень', cost: 0 },
    { level: 3, name: 'Карта за уровень', cost: 0, ids: ['b'] },
    { level: 3, name: 'Стресс макс.', cost: 1 },
  ].map((x) => ({ ...x, choices: [], effects: [] }));
  return hero;
}
test('Refund only the selected earlier choice, retaining later levels', () => {
  const h = fixture();
  const next = { ...h, ...undoPlan(h, 1).patch };
  assert.equal(next.values.Уровень, '3');
  assert.equal(remaining(next, 2), 1);
  assert.equal(remaining(next, 3), 1);
  assert.deepEqual(next.cards, ['original', 'b']);
  assert.deepEqual(next.vault, []);
  assert.equal(next.advances.at(-1).name, 'Стресс макс.');
  assert.equal(h.advances.length, 6);
});
test('Level rollback uses level numbers even for choices recorded later', () => {
  const h = fixture();
  h.advances.push(h.advances.splice(1, 1)[0]);
  const next = { ...h, ...undoPlan(h, 2).patch };
  assert.equal(next.values.Уровень, '2');
  assert.deepEqual(next.cards, ['original', 'a']);
  assert.deepEqual(next.vault, ['a']);
  assert.equal(remaining(next, 2), 0);
});
test('Refund both multiclass points without removing a shared card', () => {
  const h = fixture();
  h.advances.push({
    level: 5,
    name: 'Мультикласс',
    cost: 2,
    ids: ['a', 'extra'],
    choices: [],
  });
  h.cards.push('extra');
  const next = { ...h, ...undoPlan(h, 6).patch };
  assert.equal(remaining(next, 5), 2);
  assert.deepEqual(next.cards, ['original', 'a', 'b']);
});
