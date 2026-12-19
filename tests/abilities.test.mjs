import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../src/dh/model.ts';
import { sources, calculate, config } from '../src/dh/rules.ts';
import {
  draft,
  newPart,
  toggle,
  running,
  expire,
} from '../src/dh/abilities.ts';
const cards = ['domain-card/boost', 'domain-card/forceful-push'].map((id) => ({
  id,
  kind: 'domain-card',
  title: id,
  body: '',
}));
test('Boost preserves old settings, charges once and ends on damage or miss', () => {
  const h = fresh(),
    id = cards[0].id;
  h.cards = [id];
  h.rules = { [id]: { tags: ['Свой тег'], effects: [] } };
  const source = () => sources(h, cards, [])[0];
  Object.assign(h, toggle(h, source(), 'boost', h.values));
  assert.equal(h.values.Стресс, '1');
  assert.equal(source().tags[0], 'Свой тег');
  assert.equal(running([source()])[0].parts[1].die, 'd10');
  assert.equal(running([source()])[0].parts[0].kind, 'Преимущество');
  for (const event of ['damage', 'До конца атаки', 'short'])
    assert.equal(expire(h.rules, event)[id].abilities[0].active, false);
  Object.assign(h, toggle(h, source(), 'boost', h.values));
  assert.equal(h.values.Стресс, '1');
  h.values.Стресс = '6';
  assert.equal(toggle(h, source(), 'boost', h.values), undefined);
});
test('Forceful push d6 is optional and expires after damage', () => {
  const h = fresh();
  h.cards = [cards[1].id];
  const live = () => sources(h, cards, []);
  assert.equal(running(live()).length, 0);
  Object.assign(h, toggle(h, live()[0], 'push', h.values));
  assert.equal(running(live())[0].parts[0].die, 'd6');
  h.rules = expire(h.rules, 'damage');
  assert.equal(running(live()).length, 0);
});
test('Custom item gives weapon and bonus only while equipped, recovery limited per long rest', () => {
  const h = fresh(),
    item = {
      id: 'test',
      slot: 'armor',
      active: true,
      feature: '',
      title: 'Test',
      custom: true,
    };
  const id = 'gear/test';
  h.rules = {
    [id]: config.parse({
      effects: [],
      tags: [],
      abilities: [
        {
          ...draft('Test'),
          duration: 'Постоянно',
          condition: 'В доспехе',
          parts: [newPart('Бонус'), { ...newPart('Оружие'), text: 'Когти' }],
        },
        {
          ...draft('Heal', 'heal'),
          duration: 'Мгновенно',
          limit: 1,
          reset: 'long',
          parts: [{ ...newPart('Восстановить'), target: 'Надежда' }],
        },
      ],
    }),
  };
  const live = () => sources(h, [], [item]);
  assert.equal(calculate(h.values, live()).values.Урон, '1');
  assert.ok(live().some((s) => s.weapon?.title === 'Когти'));
  const use = () => toggle(h, live()[0], 'heal', h.values);
  Object.assign(h, use());
  assert.equal(h.values.Надежда, '3');
  h.rules = expire(h.rules, 'short');
  assert.equal(use(), undefined);
  h.rules = expire(h.rules, 'long');
  assert.ok(use());
  item.active = false;
  assert.equal(running(live()).length, 0);
});
