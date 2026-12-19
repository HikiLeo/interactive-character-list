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
