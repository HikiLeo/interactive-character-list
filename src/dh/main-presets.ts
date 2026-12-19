import type { Rule } from './rules';

const attack = (effects: Rule['effects'] = [], tags: string[] = []): Rule => ({
  tags: ['Атака', ...tags],
  effects,
});
const bonus = (target: string, amount: number, scale = '') => ({
  target,
  amount,
  scale,
});
const action = (
  label: string,
  instruction: string,
  cost: 'Стресс' | 'Надежда',
): Rule => ({ ...attack(), actions: [{ label, instruction, cost }] });

const plain = [
  'wand',
  'dualstaff',
  'shortstaff',
  'arcane-gauntlets',
  'hand-runes',
  'hallowed-axe',
  'glowing-rings',
  'crossbow',
  'quarterstaff',
  'mace',
  'longsword',
  'dagger',
  'spear',
  'shortbow',
  'cutlass',
  'battleaxe',
  'returning-blade',
  'greatstaff',
  'elder-bow',
  'greatbow',
  'gilded-falchion',
  'mage-orb',
  'scepter',
  'double-flail',
  'floating-bladeshards',
  'ego-blade',
  'casting-sword',
  'yutari-bloodbow',
  'knuckle-blades',
  'talon-blades',
  'hammer-of-exota',
  'devouring-dagger',
  'steelforged-halberd',
  'scepter-of-elias',
  'blunderbuss',
  'ilmaris-rifle',
  'black-powder-revolver',
  'magus-revolver',
  'hand-cannon',
  'urok-broadsword',
  'widogast-pendant',
  'gilded-bow',
  'firestaff',
  'ghostblade',
  'meridian-cutlass',
  'spiked-bow',
  'siphoning-gauntlets',
  'curved-dagger',
  'extended-polearm',
];
const entries: Record<string, Rule> = {};
const set = (ids: string[], rule: Rule) => {
  for (const id of ids) entries['gear/' + id] = rule;
};
const tiers = (ids: string[]) =>
  ids.flatMap((id) =>
    ['', 'improved-', 'advanced-', 'legendary-'].map((prefix) => prefix + id),
  );
set(plain, attack());
set(tiers(plain.slice(0, 17)), attack());
set(
  [
    'improved-scepter',
    'advanced-scepter',
    'legendary-scepter',
    'improved-greatstaff',
    'advanced-greatstaff',
    'legendary-greatstaff',
  ],
  attack(),
);
set(tiers(['halberd', 'longbow']), attack([bonus('Искусность', -1)]));
set(tiers(['warhammer', 'greatsword']), attack([bonus('Уклонение', -1)]));
set(
  [
    ...tiers(['broadsword']),
    'keepers-staff',
    'war-scythe',
    'finehair-bow',
    'thistlebow',
    'aantari-bow',
  ],
  attack([bonus('Атака этим оружием', 1)]),
);
set(
  [...tiers(['rapier']), 'bladed-whip', 'dual-ended-sword'],
  action(
    'Добавить вторую цель',
    'Выберите ещё одно существо в пределах дальности текущей атаки.',
    'Стресс',
  ),
);
set(['wand-of-enthrallment'], {
  ...action(
    'Усилить бросок Влияния',
    'Добавьте +2 к результату текущего броска Влияния.',
    'Стресс',
  ),
  tags: ['Атака', 'Социалка'],
});
set(
  ['runes-of-ruination', 'bloodstaff'],
  action(
    'Отметить стресс после попадания',
    'Стоимость обязательна после успешной атаки этим оружием.',
    'Стресс',
  ),
);
set(
  ['axe-of-fortunis'],
  action(
    'Перебросить атаку',
    'Используйте после неудачной атаки этим оружием.',
    'Стресс',
  ),
);
set(
  ['hammer-of-wrath'],
  action(
    'Подготовить d20',
    'Отметьте стресс до броска атаки и используйте d20 как кость урона этой атаки.',
    'Стресс',
  ),
);
set(
  ['ricochet-axes'],
  action(
    'Добавить цель рикошета',
    'Отметьте одну ячейку за каждую дополнительную цель в пределах дистанции.',
    'Стресс',
  ),
);
set(
  ['impact-gauntlet'],
  action(
    'Отбросить цель',
    'После попадания отбросьте цель на далёкую дистанцию.',
    'Надежда',
  ),
);
set(
  ['swinging-ropeblade'],
  action(
    'Связать или притянуть цель',
    'После попадания выберите обездвиживание или притягивание вплотную.',
    'Надежда',
  ),
);
set(
  ['flickerfly-blade'],
  attack([bonus('Урон этим оружием', 1, 'Проворность')]),
);
set(['fusion-gloves'], attack([bonus('Урон этим оружием', 1, 'Уровень')]));
set(['sledge-axe'], attack([bonus('Проворность', -1)]));
set(
  ['bravesword'],
  attack([bonus('Уклонение', -1), bonus('Тяж. урон', 3)], ['Защита']),
);
set(['labrys-axe'], attack([bonus('Броня макс.', 1)], ['Защита']));
set(
  ['retractable-saber', 'sword-of-light-and-flame'],
  attack([], ['Исследование']),
);
set(['blessed-anlace'], attack([], ['Поддержка']));
set(['midas-scythe', 'wand-of-essek'], attack());
export const mainPresets = entries;
