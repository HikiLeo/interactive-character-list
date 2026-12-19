import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fresh } from '../src/dh/model.ts';
import { calculate, defaults, sources } from '../src/dh/rules.ts';
import { resetCounters } from '../src/dh/rest.ts';
const catalog = JSON.parse(
  fs.readFileSync(new URL('../src/dh/cards.json', import.meta.url)),
);
test('Every catalog card has an action tag', () => {
  for (const card of catalog)
    assert.ok(defaults(card.id, undefined, card).tags.length, card.id);
});
test('Rest resets only counters of the corresponding frequency', () => {
  const rules = Object.fromEntries(
    ['short', 'long', 'session'].map((reset) => [
      reset,
      {
        tags: [],
        effects: [],
        counter: { label: reset, max: 3, value: 2, reset },
      },
    ]),
  );
  const read = (event) =>
    Object.values(resetCounters(rules, event)).map((r) => r.counter.value);
  assert.deepEqual(read('short'), [0, 2, 2]);
  assert.deepEqual(read('long'), [0, 0, 2]);
  assert.deepEqual(read('session'), [2, 2, 0]);
});
test('Unarmored defense and spiritual weapon follow active equipment', () => {
  const h = fresh();
  h.cards = ['domain-card/bare-bones', 'subclass/divine-wielder-foundation'];
  h.values.Сила = '2';
  const weapon = {
    id: 'test',
    title: 'Test',
    slot: 'main',
    range: 'Близко',
    feature: '',
    active: true,
  };
  const armor = {
    id: 'test-armor',
    title: 'Armor',
    slot: 'armor',
    feature: '',
    active: true,
  };
  const active = sources(h, catalog, [weapon]);
  assert.equal(calculate(h.values, active).values['Броня макс.'], '5');
  assert.equal(
    active.find((s) => s.id === 'linked/divine/test').weapon.range,
    'Средне',
  );
  assert.equal(
    calculate(h.values, sources(h, catalog, [armor])).values['Броня макс.'],
    '3',
  );
  assert.ok(
    !sources({ ...h, vault: [h.cards[1]] }, catalog, [weapon]).some((s) =>
      s.id.startsWith('linked/'),
    ),
  );
});
test('IronTree thresholds depend on marked slots after other armor bonuses', () => {
  const hero = fresh();
  const armor = {
    id: 'irontree-breastplate-armor',
    slot: 'armor',
    active: true,
    feature: '',
  };
  const active = sources(hero, catalog, [armor]);
  const values = { ...hero.values, 'Броня макс.': '4' };
  assert.equal(
    calculate({ ...values, Броня: '3' }, active).values['Значит. урон'],
    '7',
  );
  assert.equal(
    calculate({ ...values, Броня: '4' }, active).values['Значит. урон'],
    '9',
  );
  assert.equal(
    calculate({ ...values, Броня: '4' }, sources(hero, catalog, [])).values[
      'Значит. урон'
    ],
    '7',
  );
});
test('Armor action cost is exposed only while equipped', () => {
  const hero = fresh();
  const armor = {
    id: 'runetan-floating-armor',
    slot: 'armor',
    active: true,
    feature: '',
  };
  assert.equal(sources(hero, catalog, [armor])[0].actions[0].cost, 'Броня');
  armor.active = false;
  assert.equal(sources(hero, catalog, [armor]).length, 0);
});
test('Offhand paired bonus and sling mode require active equipment', () => {
  const hero = fresh();
  const paired = { id: 'shortsword', slot: 'off', active: true, feature: '' };
  const sling = { id: 'hand-sling', slot: 'off', active: true, feature: '' };
  const bonus = (gear) =>
    calculate(hero.values, sources(hero, catalog, gear)).values[
      'Урон основного оружия вплотную'
    ];
  assert.equal(bonus([paired]), '2');
  paired.active = false;
  assert.equal(bonus([paired]), undefined);
  const mode = sources(hero, catalog, [sling]).find(
    (s) => s.id === 'linked/hand-sling',
  );
  assert.equal(mode.weapon.range, 'Средне');
  assert.equal(mode.weapon.damage, 'd8 + 4');
});
import { actionCost } from '../src/dh/action-cost.ts';
test('Action costs spend hope and remaining health and mark stress', () => {
  const values = fresh().values;
  assert.equal(actionCost(values, values, 'Надежда', 2), 0);
  assert.equal(actionCost(values, values, 'Надежда', 3), undefined);
  assert.equal(actionCost(values, values, 'Стресс', 2), 2);
  assert.equal(actionCost(values, values, 'Здоровье', 1), 5);
});
test('A linked ancestry attack disappears when its card is stored', () => {
  const h = fresh();
  h.cards = ['ancestry/drakona', 'ancestry/ribbet'];
  const active = sources(h, catalog, []);
  assert.equal(
    active.find((s) => s.id === 'linked/drakona').weapon.damage,
    'd8',
  );
  assert.equal(
    active.find((s) => s.id === 'linked/ribbet').weapon.damage,
    'd12',
  );
  h.vault = ['ancestry/drakona'];
  assert.ok(!sources(h, catalog, []).some((s) => s.id === 'linked/drakona'));
});
test('Equipped reliable weapon identifies its own attack modifier', () => {
  const h = fresh();
  const weapon = {
    id: 'broadsword',
    slot: 'main',
    title: 'Меч',
    active: true,
    feature: '',
  };
  const result = calculate(h.values, sources(h, catalog, [weapon]));
  assert.deepEqual(
    result.lines.find((l) => l.target === 'Атака этим оружием'),
    {
      id: 'gear/broadsword',
      target: 'Атака этим оружием',
      source: 'Меч',
      value: 1,
    },
  );
  assert.equal(result.values.Атака, undefined);
});
