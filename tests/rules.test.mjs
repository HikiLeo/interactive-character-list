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
