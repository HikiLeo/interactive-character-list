import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fresh } from '../src/dh/model.ts';
import { calculate, sources, comboDie, plus } from '../src/dh/rules.ts';
import { placeCards, domainHand } from '../src/dh/hand.ts';
import { remaining, undoPlan } from '../src/dh/history.ts';
import { groupDice } from '../src/dh/damage-roll.ts';
import { toggle, running, expire } from '../src/dh/abilities.ts';
import { readFileSync } from 'node:fs';
const cards = JSON.parse(
  readFileSync(new URL('../src/dh/cards.json', import.meta.url)),
);
const ids = [
  'untouchable',
  'body-basher',
  'boost',
  'armorer',
  'forceful-push',
  'support-tank',
  'i-see-it-coming',
].map((n) => 'domain-card/' + n);
test('Five domain cards, independent of class, ancestry and repeated additions', () => {
  const h = fresh();
  Object.assign(h, placeCards(h, cards, ['ancestry/orc', ...ids.slice(0, 4)]));
  Object.assign(h, placeCards(h, cards, ['class/playtest-fighter', ...ids]));
  assert.deepEqual(h.vault, ids.slice(5));
  assert.equal(domainHand(h, cards).length, 5);
  assert.equal(h.cards.length, 9);
  assert.ok(!sources(h, cards, []).some((s) => h.vault.includes(s.id)));
});
test('Untouchable uses final agility once including legacy +1 and turns off in vault', () => {
  const h = fresh(),
    id = ids[0];
  h.cards = [id];
  h.values.Проворность = '1';
  h.advances = [{ level: 2, choices: [], effects: [plus('Проворность', 2)] }];
  const total = () =>
    calculate(h.values, sources(h, cards, [])).values.Уклонение;
  assert.equal(total(), '11');
  h.rules = { [id]: { effects: [plus('Уклонение')], tags: ['Защита'] } };
  assert.equal(total(), '11');
  h.values.Проворность = '2';
  assert.equal(total(), '12');
  h.vault = [id];
  assert.equal(total(), '10');
});
test('Orc tusks consume one hope and add d6 to one damage pool', () => {
  const h = fresh();
  h.cards = ['ancestry/orc'];
  const live = () => sources(h, cards, []);
  Object.assign(h, toggle(h, live()[0], 'tusks', h.values));
  assert.equal(h.values.Надежда, '1');
  const parts = running(live())[0].parts;
  assert.equal(
    groupDice('3d8 + 3d6', [
      ...parts,
      { amount: 1, die: 'd6' },
      { amount: 1, die: 'd10' },
    ]),
    '3d8 + 5d6 + 1d10',
  );
  h.rules = expire(h.rules, 'damage');
  assert.equal(running(live()).length, 0);
});
test('Paper transfer has no duplicate choices and can level normally', () => {
  const h = {
    ...fresh(),
    startLevel: 5,
    advances: [
      {
        name: 'Новый уровень',
        cost: 0,
        level: 6,
        choices: [],
        effects: [],
        ids: [],
      },
    ],
  };
  assert.equal(remaining(h, 5), 0);
  assert.equal(remaining(h, 6), 2);
  assert.equal(undoPlan(h, 0).patch.startLevel, 5);
  assert.equal(comboDie([], 1), 6);
  assert.equal(comboDie([{ name: 'Кость комбо' }], 1), 8);
});

test('Combo d6 to d8 costs a free choice and cannot repeat in rank 3', async () => {
  const { comboStatus } = await import('../src/dh/combo.ts');
  const h = fresh();
  h.values.Уровень = '5';
  h.advances = [
    { name: 'Кость комбо', rank: 2, level: 4, cost: 1 },
    { name: 'Выборы', rank: 3, level: 5, cost: 2 },
  ];
  assert.equal(comboStatus(h).available, false);
  h.values.Уровень = '6';
  assert.equal(comboStatus(h).available, true);
  assert.equal(comboStatus(h).next, 8);
  h.advances.push({ name: 'Кость комбо', rank: 3, level: 6, cost: 1 });
  assert.equal(comboStatus(h).die, 8);
  assert.equal(comboStatus(h).available, false);
  assert.equal(remaining(h, 6), 1);
});
