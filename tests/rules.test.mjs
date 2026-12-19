import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, sources, migrate, plus, extras } from '../src/dh/rules.ts';
import { fresh } from '../src/dh/model.ts';

test('Unequipping or storing removes only the corresponding modifiers', () => {
  const h = fresh();
  h.cards = ['a'];
  h.rules = { a: { tags: ['Защита'], effects: [plus('Уклонение', 2)] } };
  const mail = {
    active: true,
    slot: 'armor',
    id: 'mail',
    feature: 'Тяжёлое: −1 к Уклонению',
  };
  const evasion = () =>
    calculate(h.values, sources(h, [{ id: 'a' }], [mail])).values.Уклонение;
  assert.equal(evasion(), '11');
  h.vault = ['a'];
  assert.equal(evasion(), '9');
  mail.active = false;
  assert.equal(evasion(), '10');
  h.vault = [];
  assert.equal(evasion(), '12');
  assert.equal(h.values.Уклонение, '10');
});
test('Strength damage reads the advanced trait regardless of source order', () => {
  const h = fresh();
  h.values.Сила = '2';
  h.cards = ['domain-card/body-basher'];
  h.advances = [
    {
      level: 2,
      rank: 2,
      name: 'Две характеристики',
      cost: 1,
      choices: ['Сила', 'Знание'],
      effects: [plus('Сила'), plus('Знание')],
    },
  ];
  const active = sources(
    { ...h, ...extras.parse(h) },
    [{ id: h.cards[0] }],
    [],
  );
  for (const sources of [active, active.slice().reverse()]) {
    const result = calculate(h.values, sources);
    assert.equal(result.values['Урон вплотную'], '3');
    assert.equal(result.values.Сила, '3');
  }
});
test('Legacy trait and proficiency values survive migration', () => {
  const h = migrate({
    ...fresh(),
    values: { Ловкость: '-1', Владение: '3' },
    gear: [{ trait: 'Ловкость' }],
  });
  assert.deepEqual(h.values, { Проворность: '-1', Мастерство: '3' });
  assert.equal(h.gear[0].trait, 'Проворность');
  assert.deepEqual(migrate(h), h);
});
import { rankOf, targets } from '../src/dh/rules.ts';
test('Header and advancement use the same four ranks', () => {
  assert.deepEqual(
    Array.from({ length: 10 }, (_, i) => rankOf(i + 1)),
    [1, 2, 2, 2, 3, 3, 3, 4, 4, 4],
  );
});
test('All numeric targets stack across advancement and cards, including cancelling penalties', () => {
  const h = fresh();
  h.cards = ['card'];
  h.rules = { card: { tags: [], effects: targets.map((k) => plus(k, 2)) } };
  h.advances = [
    {
      name: 'Уклонение',
      level: 2,
      rank: 2,
      cost: 1,
      choices: [],
      effects: [plus('Уклонение')],
    },
  ];
  const run = () => calculate(h.values, sources(h, [{ id: 'card' }], []));
  for (const k of targets)
    assert.equal(
      +run().values[k],
      Number(h.values[k] || 0) + (k === 'Уклонение' ? 3 : 2),
      k,
    );
  h.rules.card.effects = [plus('Уклонение', -1)];
  assert.equal(run().values.Уклонение, '10');
  assert.deepEqual(
    run().lines.map((l) => l.value),
    [-1, 1],
  );
  h.vault = ['card'];
  assert.equal(run().values.Уклонение, '11');
});
