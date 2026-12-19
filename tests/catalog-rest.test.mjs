import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fresh } from '../src/dh/model.ts';
import { calculate, counterRule, defaults, fighterStrike, sources } from '../src/dh/rules.ts';
import { resetCounters } from '../src/dh/rest.ts';
const catalog = JSON.parse(
  fs.readFileSync(new URL('../src/dh/cards.json', import.meta.url)),
);
const equipment = JSON.parse(
  fs.readFileSync(new URL('../src/dh/equipment.json', import.meta.url)),
);
test('Every catalog card has an action tag', () => {
  for (const card of catalog)
    assert.ok(defaults(card.id, undefined, card).tags.length, card.id);
});
test('Every catalog entry can be applied to a fresh sheet on its own', () => {
  for (const card of catalog) {
    const hero = fresh();
    hero.cards = [card.id];
    const active = sources(hero, catalog, []);
    assert.ok(active.some((source) => source.id === card.id), card.id);
    assert.doesNotMatch(JSON.stringify(calculate(hero.values, active)), /"NaN"/, card.id);
  }
  for (const item of equipment) {
    const hero = fresh();
    const active = sources(hero, catalog, [{ ...item, active: true }]);
    assert.ok(active.some((source) => source.id === 'gear/' + item.id), item.id);
    assert.doesNotMatch(JSON.stringify(calculate(hero.values, active)), /"NaN"/, item.id);
  }
});
test('Fighter Strike stays visible and activates only without an equipped weapon', () => {
  const hero = fresh();
  const fighter = catalog.find((card) => card.id === 'class/playtest-fighter');
  assert.equal(fighterStrike(hero, catalog, []), undefined);
  hero.cards = [fighter.id];
  hero.values['Характеристика удара бойца'] = 'Проворность';
  const armor = { id: 'test-armor', slot: 'armor', active: true, feature: '' };
  const active = fighterStrike(hero, catalog, [armor]);
  assert.equal(active.active, true);
  assert.equal(active.trait, 'Проворность');
  assert.equal(active.damage, 'd8 + d6');
  const attack = (gear) =>
    sources(hero, catalog, gear).find((source) => source.id === 'gear/fighter-strike');
  assert.deepEqual(attack([armor]).weapon, active);
  assert.equal(calculate(hero.values, sources(hero, catalog, [armor])).values.Уклонение, '11');
  for (const slot of ['main', 'off']) {
    const weapon = { id: 'test-weapon', title: 'Меч', slot, active: true, feature: '' };
    assert.equal(fighterStrike(hero, catalog, [armor, weapon]).active, false);
    assert.equal(attack([armor, weapon]), undefined);
    assert.equal(calculate(hero.values, sources(hero, catalog, [armor, weapon])).values.Уклонение, '10');
    assert.deepEqual(attack([armor, { ...weapon, active: false }]).weapon, active);
  }
  assert.equal(hero.gear, undefined);
  hero.vault = [fighter.id];
  assert.equal(fighterStrike(hero, catalog, []), undefined);
  hero.values.Класс = fighter.title;
  assert.deepEqual(fighterStrike(hero, catalog, []), active);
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
import { actionCost, recoverResource } from '../src/dh/action-cost.ts';
test('Action costs spend hope and remaining health and mark stress', () => {
  const values = fresh().values;
  assert.equal(actionCost(values, values, 'Надежда', 2), 0);
  assert.equal(actionCost(values, values, 'Надежда', 3), undefined);
  assert.equal(actionCost(values, values, 'Стресс', 2), 2);
  assert.equal(actionCost(values, values, 'Здоровье', 1), 5);
  assert.equal(actionCost(values, values, 'Стресс', -1), undefined);
  assert.equal(actionCost(values, values, 'Стресс', 1.5), undefined);
});
test('Recovery is capped and Swift Step gains Hope only with no marked Stress', () => {
  const values = { ...fresh().values, Здоровье: '5', Стресс: '1', Броня: '1' };
  const heal = (resource, amount, extra = {}, current = values) =>
    recoverResource(current, values, { resource, amount, ...extra }, () => 4);
  assert.equal(heal('Здоровье', 6, { die: true }).Здоровье, '6');
  assert.equal(heal('Броня', 3).Броня, '0');
  const after = heal('Стресс', 1, { hopeIfClean: true });
  assert.equal(after.Стресс, '0');
  assert.equal(after.Надежда, '2');
  assert.equal(heal('Стресс', 1, { hopeIfClean: true }, after).Надежда, '3');
  assert.equal(heal('Надежда', 2, {}, { ...values, Надежда: '5' }).Надежда, '6');
});
test('Touched benefits require four domain cards in hand including the source', () => {
  const hero = fresh();
  const touched = catalog.find((card) => card.id === 'domain-card/arcana-touched');
  hero.cards = [
    touched.id,
    ...catalog.filter((card) => card.domain === touched.domain && card.id !== touched.id)
      .slice(0, 3).map((card) => card.id),
  ];
  const spell = () =>
    calculate(hero.values, sources(hero, catalog, [])).values['Бросок заклинания'];
  assert.equal(spell(), '1');
  hero.vault = [hero.cards[3]];
  assert.equal(spell(), undefined);
  hero.vault = [];
  assert.equal(spell(), '1');
});
test('Frenzy prevents marking armor and refreshes only after a long rest', () => {
  const hero = fresh();
  const id = 'domain-card/frenzy';
  hero.cards = [id];
  const before = sources(hero, catalog, []).find((source) => source.id === id);
  assert.equal(before.effects.length, 0);
  hero.rules = { [id]: counterRule(before, 1) };
  hero.modes = { [id]: 'frenzy' };
  const active = sources(hero, catalog, []);
  const totals = calculate(hero.values, active).values;
  assert.equal(totals.Урон, '10');
  assert.equal(totals['Тяж. урон'], '21');
  assert.equal(actionCost(hero.values, totals, 'Броня', 1), undefined);
  assert.equal(actionCost(hero.values, totals, 'Броня', 0), 0);
  assert.equal(resetCounters(hero.rules, 'short')[id].counter.value, 1);
  assert.equal(resetCounters(hero.rules, 'long')[id].counter.value, 0);
  hero.vault = [id];
  const inactive = calculate(hero.values, sources(hero, catalog, [])).values;
  assert.equal(actionCost(hero.values, inactive, 'Броня', 1), 1);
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
test('Element mode only modifies active cards and uses effective mastery', () => {
  const hero = fresh();
  hero.cards = [
    'subclass/warden-of-the-elements-foundation',
    'subclass/warden-of-the-elements-mastery',
  ];
  const source = hero.cards[0];
  const total = () => calculate(hero.values, sources(hero, catalog, [])).values;
  hero.modes = { [source]: 'earth' };
  assert.equal(total()['Значит. урон'], '8');
  hero.modes[source] = 'fire';
  assert.equal(total()['Мастерство урона'], '1');
  hero.modes[source] = 'air';
  assert.equal(total().Уклонение, '11');
  hero.vault = [source];
  assert.equal(total().Уклонение, '10');
});
test('Hybrid damage die changes with subclass advancement and stops at full stress', () => {
  const hero = fresh();
  const source = 'subclass/order-of-the-lycan-foundation';
  hero.cards = [source, 'subclass/order-of-the-lycan-specialization'];
  hero.modes = { [source]: 'hybrid' };
  const total = () => calculate(hero.values, sources(hero, catalog, [])).values;
  assert.equal(total()['Кость гибридной формы'], '6');
  hero.values.Стресс = hero.values['Стресс макс.'];
  assert.equal(total()['Кость гибридной формы'], undefined);
});
test('War school barrier depends on current Hope', () => {
  const hero = fresh();
  hero.cards = ['subclass/school-of-war-specialization'];
  const total = () => calculate(hero.values, sources(hero, catalog, [])).values;
  assert.equal(total().Уклонение, '11');
  hero.values.Надежда = '1';
  assert.equal(total().Уклонение, '10');
});
test('Force of Nature only exposes its armor recovery in the spirit form', () => {
  const hero = fresh();
  const id = 'domain-card/force-of-nature';
  hero.cards = [id];
  const active = () => sources(hero, catalog, []);
  const actions = () => active().find((source) => source.id === id).actions;
  assert.equal(actions().length, 1);
  hero.modes = { [id]: 'force' };
  assert.equal(actions()[1].recover.resource, 'Броня');
  assert.equal(calculate(hero.values, active()).values.Урон, '10');
  hero.modes = {};
  assert.equal(actions().length, 1);
});
