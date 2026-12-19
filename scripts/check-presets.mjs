import { readFileSync } from 'node:fs';
import { presets } from '../src/dh/presets.ts';
import { config, targets } from '../src/dh/rules.ts';
import { traits } from '../src/dh/model.ts';

const load = (name) =>
  JSON.parse(
    readFileSync(
      new URL('../src/dh/' + name + '.json', import.meta.url),
      'utf8',
    ),
  );
const catalog = new Map([
  ...load('cards').map((c) => [
    c.id,
    { group: c.kind, title: c.title, info: c.info, text: c.body },
  ]),
  ...load('equipment').map((x) => [
    'gear/' + x.id,
    {
      group: x.slot,
      title: x.title,
      info: [x.grip, x.range, x.trait, x.damage, x.type]
        .filter(Boolean)
        .join(' · '),
      text: x.feature,
    },
  ]),
]);
const invalid = [];
for (const [id, rule] of Object.entries(presets)) {
  const checked = config.strict().safeParse(rule);
  if (
    !catalog.has(id) ||
    !checked.success ||
    rule.tags.some(
      (t) => !t.trim() || t.trim() !== t || ['Все', 'Без тегов'].includes(t),
    ) ||
    new Set(rule.tags).size !== rule.tags.length ||
    rule.effects.some(
      (e) =>
        !targets.includes(e.target) ||
        !['', 'Уровень', 'Мастерство','Стресс', 'Половина Проворности', ...traits].includes(e.scale) ||
        !e.amount,
    )
  ) {
    invalid.push(id);
  }
}
if (invalid.length) {
  console.error('Проверьте настройки', invalid);
  process.exitCode = 1;
}
const pending = [...catalog].filter(([id]) => !Object.hasOwn(presets, id));
console.log(
  'Записей с индивидуальными настройками',
  catalog.size - pending.length,
  'из',
  catalog.size,
);
const group = process.argv[2];
if (group)
  for (const [id, data] of pending
    .filter(([, x]) => x.group === group)
    .slice(0, 20)) {
    console.log(JSON.stringify({ id, ...data }));
  }
else
  for (const g of new Set([...catalog.values()].map((x) => x.group))) {
    console.log(g, pending.filter(([, x]) => x.group === g).length);
  }
