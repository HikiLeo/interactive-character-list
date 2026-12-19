import { ability, eligible, running } from './abilities.ts';
import { z } from 'zod';
import { traits, resources, combat, type Hero } from './model.ts';
import type { Card } from './catalog';
import type { Item } from './gear';
import { presets } from './presets.ts';
export const rankOf = (level: number) =>
  level >= 8 ? 4 : level >= 5 ? 3 : level >= 2 ? 2 : 1;
export const comboDie = (advances: Advance[] = [], initial = 0): number =>
  [4, 6, 8, 10, 12, 20][
    Math.min(
      5,
      Math.max(0, Math.trunc(initial) || 0) +
        advances.filter((a) => a.name === 'Кость комбо').length,
    )
  ];
export function isFighter(hero: Hero, cards: Card[]) {
  return cards.some(
    (c) =>
      c.id === 'class/playtest-fighter' &&
      (hero.values.Класс === c.title ||
        (hero.cards.includes(c.id) && !hero.vault.includes(c.id))),
  );
}

const effect = z.object({
  target: z.string(),
  amount: z.number(),
  scale: z.string(),
  condition: z
    .enum([
      'unarmored',
      'unarmed',
      'armored',
      'full-stress',
      'dim-light',
      'full-armor',
      'hope-two',
      'mode-earth',
      'mode-air',
      'mode-fire',
      'mode-water',
      'mode-hybrid',
      'mode-relentless',
      'mode-focus',
      'mode-frenzy',
      'mode-surge',
      'mode-force',
    ])
    .optional(),
});
export const config = z.object({
  abilities: z.array(ability).optional(),
  handDomain: z.string().optional(),
  linkedItems: z.array(z.string()).optional(),
  actions: z
    .array(
      z.object({
        label: z.string(),
        instruction: z.string(),
        cost: z.enum(['Броня', 'Стресс', 'Надежда', 'Здоровье']),
        amount: z.number().int().min(0).max(9).optional(),
        amountLabel: z.string().optional(),
        track: z.boolean().optional(),
        store: z.boolean().optional(),
        requiresMode: z.string().optional(),
        mode: z
          .enum([
            'earth',
            'air',
            'fire',
            'water',
            'hybrid',
            'relentless',
            'focus',
            'reckless',
            'smite',
            'rage',
            'frenzy',
            'surge',
            'inevitable',
            'force',
          ])
          .optional(),
        recover: z
          .object({
            resource: z.enum(['Здоровье', 'Стресс', 'Броня', 'Надежда']),
            amount: z.number().int().positive(),
            perCost: z.boolean().optional(),
            die: z.boolean().optional(),
            hopeIfClean: z.boolean().optional(),
          })
          .optional(),
      }),
    )
    .optional(),
  tags: z.array(z.string()),
  effects: z.array(effect),
  counter: z
    .object({
      label: z.string(),
      max: z.number().int().min(1).max(999),
      value: z.number().int().min(0),
      reset: z.enum(['short', 'long', 'session']).optional(),
    })
    .optional(),
});
export const advancement = z.object({
  level: z.number().int().min(2).max(10),
  ids: z.array(z.string()).optional(),
  rank: z.number(),
  name: z.string(),
  choices: z.array(z.string()),
  cost: z.number(),
  effects: z.array(effect),
});
export const extras = z.object({
  modes: z.record(z.string(), z.string()).optional(),
  dimLight: z.boolean().optional(),
  rules: z.record(z.string(), config).optional(),
  advances: z.array(advancement).optional(),
  startLevel: z.number().optional(),
});
export type Extras = z.infer<typeof extras>;
export type Rule = z.infer<typeof config>;
export type Advance = z.infer<typeof advancement>;
export type Source = Rule & {
  id: string;
  title: string;
  body: string;
  weapon?: Item;
  base?: Record<string, string>;
  rule?: Rule;
};
export function counterRule(source: Source, value: number): Rule | undefined {
  if (!source.counter) return;
  const { tags, effects, actions, linkedItems, abilities, handDomain } =
    source.rule ?? source;
  return {
    tags,
    effects,
    actions,
    linkedItems,
    abilities,
    handDomain,
    counter: { ...source.counter, value },
  };
}
export const tags = [
  'Атака',
  'Защита',
  'Реакция',
  'Социалка',
  'Поддержка',
  'Исследование',
];
export const targets = [
  ...traits,
  ...combat,
  ...resources.map((r) => r + ' макс.'),
  'Атака',
  'Урон',
  'Урон вплотную',
  'Урон основного оружия вплотную',
  'Атака этим оружием',
  'Урон этим оружием',
  'Доп. d4 вплотную',
  'Мастерство урона',
  'Бросок заклинания',
  'Блокировка брони',
  'Кость гибридной формы',
  ...Array.from({ length: 5 }, (_, i) => 'Бонус ' + (i + 1)),
];
export const plus = (target: string, amount = 1, scale = '') => ({
  target,
  amount,
  scale,
});
export function configured(stored: Rule | undefined, preset: Rule): Rule {
  if (!stored) return preset;
  const half = preset.effects.find((e) => e.scale === 'Половина Проворности');
  const effects = half
    ? stored.effects.map((e) =>
        e.target === 'Уклонение' && e.amount === 1 && !e.scale && !e.condition
          ? half
          : e,
      )
    : stored.effects;
  const actions = preset.abilities?.some((a) => a.id === 'tusks')
    ? stored.actions?.filter((a) => a.label !== 'Бивни')
    : stored.actions;
  return {
    ...stored,
    effects,
    actions,
    abilities: stored.abilities ?? preset.abilities,
  };
}
export function defaults(id: string, item?: Item, card?: Card): Rule {
  const key = item ? 'gear/' + item.id : id;
  const preset =
    !item?.custom && Object.hasOwn(presets, key) ? presets[key] : undefined;
  const effects: Rule['effects'] = [];
  if (item && !item.custom) {
    for (const m of item.feature.matchAll(
      /(?:^|: |; )([+−-])(\d+) к (Уклонению|Проворности|Показателю Брони)(?=;|\.|$)/g,
    )) {
      effects.push(
        plus(
          m[3] === 'Уклонению'
            ? 'Уклонение'
            : m[3] === 'Проворности'
              ? 'Проворность'
              : 'Броня макс.',
          Number(m[2]) * (m[1] === '+' ? 1 : -1),
        ),
      );
    }
  }
  const description = (card?.body ?? item?.feature ?? '').toLowerCase();
  const detected = [
    [/атак|урон|оружи/, 'Атака'],
    [/уклон|брон|порог|входящ/, 'Защита'],
    [/реакци|когда вас|когда вы становитесь целью/, 'Реакция'],
    [/влияни|убежд|разговор|социальн/, 'Социалка'],
    [/союзник|исцел|очистить|лечение/, 'Поддержка'],
    [/поиск|замети|исслед|скрыт|путешеств/, 'Исследование'],
  ] as const;
  return {
    tags: preset?.tags.length
      ? preset.tags
      : item
        ? [
            item.slot === 'armor' ? 'Защита' : 'Атака',
            ...(item.slot === 'off' && item.title.includes('Щит')
              ? ['Защита']
              : []),
          ]
        : [
            ...new Set(
              detected
                .filter(([pattern]) => pattern.test(description))
                .map<string>(([, tag]) => tag)
                .concat(
                  card && card.kind !== 'domain-card'
                    ? [
                        card.kind === 'ancestry' || card.kind === 'community'
                          ? 'Происхождение'
                          : 'Класс',
                      ]
                    : card?.domain
                      ? [card.domain]
                      : card
                        ? ['Прочее']
                        : [],
                ),
            ),
          ],
    effects: preset?.effects ?? effects,
    actions: preset?.actions,
    counter: preset?.counter,
    linkedItems: preset?.linkedItems,
    abilities: preset?.abilities,
    handDomain: preset?.handDomain,
  };
}
export function fighterStrike(
  hero: Hero,
  cards: Card[],
  gear: Item[],
): Item | undefined {
  if (!isFighter(hero, cards)) return;
  return {
    id: 'fighter-strike',
    slot: 'main',
    title: 'Удар бойца',
    tier: '',
    damage: 'd8 + d6',
    type: 'Физический',
    trait: hero.values['Характеристика удара бойца'] || 'Сила',
    range: 'Вплотную',
    grip: '',
    major: '',
    severe: '',
    score: '',
    feature: 'Доступен без экипированного оружия',
    active: !gear.some((item) => item.active && item.slot !== 'armor'),
  };
}
export function sources(hero: Hero, cards: Card[], gear: Item[]): Source[] {
  const rules = hero.rules ?? {};
  const fighterWeapon = fighterStrike(hero, cards, gear);
  const levels =
    hero.advances?.filter((x) => x.name === 'Новый уровень').length ?? 0;
  const equipped = (slot: Item['slot']) =>
    gear.some((x) => x.active && x.slot === slot);
  const bare =
    !equipped('armor') &&
    hero.cards.includes('domain-card/bare-bones') &&
    !hero.vault.includes('domain-card/bare-bones') &&
    !cards.some((c) => c.id === 'domain-card/bare-bones' && !c.path);
  const level = Number(hero.values.Уровень || 1);
  const [major, severe] = [
    [9, 19],
    [11, 24],
    [13, 31],
    [15, 38],
  ][rankOf(level) - 1];
  const divine =
    hero.cards.includes('subclass/divine-wielder-foundation') &&
    !hero.vault.includes('subclass/divine-wielder-foundation');
  const modes = new Set(
    Object.entries(hero.modes ?? {})
      .filter(([id]) => hero.cards.includes(id) && !hero.vault.includes(id))
      .map(([, mode]) => mode),
  );
  const active = (rule: Rule): Rule & { rule: Rule } => ({
    ...rule,
    rule,
    abilities: rule.abilities?.filter((a) => eligible(a, gear, hero.dimLight)),
    actions: rule.actions?.filter(
      (action) => !action.requiresMode || modes.has(action.requiresMode),
    ),
    effects: rule.effects.filter((e) =>
      e.condition?.startsWith('mode-')
        ? modes.has(e.condition.slice(5))
        : e.condition === 'hope-two'
          ? Number(hero.values.Надежда || 0) >= 2
          : e.condition === 'unarmored'
            ? !equipped('armor')
            : e.condition === 'unarmed'
              ? !equipped('main') && !equipped('off')
              : e.condition === 'armored'
                ? equipped('armor')
                : e.condition === 'dim-light'
                  ? !!hero.dimLight
                  : true,
    ),
  });
  const hand = cards.filter(
    (c) =>
      c.kind === 'domain-card' &&
      hero.cards.includes(c.id) &&
      !hero.vault.includes(c.id),
  );
  function cardRule(card: Card) {
    const stored = hero.rules?.[card.id];
    const preset = defaults(card.id, undefined, card);
    const rule = configured(stored, preset);
    if (
      rule.handDomain &&
      hand.filter((c) => c.domain === rule.handDomain).length < 4
    )
      return {
        ...rule,
        effects: [],
        abilities: [],
        actions: [],
        counter: undefined,
      };
    return active(rule);
  }
  const base: Source[] = [
    ...(modes.has('hybrid')
      ? [
          {
            id: 'mode/hybrid',
            title: 'Гибридная форма',
            body: 'Бонусная кость действия и урона',
            tags: ['Атака'],
            effects: [
              plus(
                'Кость гибридной формы',
                hero.cards.includes('subclass/order-of-the-lycan-mastery') &&
                  !hero.vault.includes('subclass/order-of-the-lycan-mastery')
                  ? 8
                  : hero.cards.includes(
                        'subclass/order-of-the-lycan-specialization',
                      ) &&
                      !hero.vault.includes(
                        'subclass/order-of-the-lycan-specialization',
                      )
                    ? 6
                    : 4,
              ),
            ],
          },
        ]
      : []),
    ...(['drakona', 'ribbet'] as const).flatMap((kind) => {
      const id = 'ancestry/' + kind;
      if (!hero.cards.includes(id) || hero.vault.includes(id)) return [];
      const tongue = kind === 'ribbet';
      const title = tongue ? 'Длинный язык' : 'Элементальное дыхание';
      const body = tongue
        ? 'Отметьте 1 Стресс при атаке языком.'
        : 'Выберите элемент дыхания.';
      const weapon: Item = {
        id: 'linked/' + kind,
        slot: 'main',
        tier: '',
        grip: '',
        major: '',
        severe: '',
        score: '',
        active: true,
        title,
        feature: body,
        trait: tongue ? 'Искусность' : 'Инстинкт',
        range: tongue ? 'Средне' : 'Близко',
        damage: tongue ? 'd12' : 'd8',
        type: tongue ? 'Физический' : 'Магический',
      };
      return [
        { id: weapon.id, title, body, tags: ['Атака'], effects: [], weapon },
      ];
    }),
    ...gear
      .filter((x) => x.active && !x.custom)
      .flatMap((x) => {
        const alternate =
          /Универсальное:.*характеристиками:\s*([^,]+),\s*([^,]+),\s*(d\d+(?:\s*\+\s*\d+)?)/i.exec(
            x.feature,
          );
        if (!alternate || x.id === 'hand-sling') return [];
        const [_, trait, range, damage] = alternate;
        const title = x.title + ' · ' + range;
        return [
          {
            id: 'linked/alternate/' + x.id,
            title,
            body: x.feature,
            tags: ['Атака'],
            effects: [],
            weapon: {
              ...x,
              id: 'alternate/' + x.id,
              title,
              trait,
              range,
              damage,
            },
          },
        ];
      }),
    ...gear
      .filter((x) => x.active && x.id === 'hand-sling' && !x.custom)
      .map((x) => ({
        id: 'linked/hand-sling',
        title: x.title + ' · Средне',
        body: x.feature,
        tags: ['Атака'],
        effects: [],
        weapon: {
          ...x,
          id: 'linked/hand-sling',
          title: x.title + ' · Средне',
          trait: 'Искусность',
          range: 'Средне',
          damage: 'd8 + 4',
        },
      })),
    ...(divine
      ? gear
          .filter(
            (x) =>
              x.active &&
              x.slot !== 'armor' &&
              ['Вплотную', 'Близко'].includes(x.range),
          )
          .map((weapon) => ({
            id: 'linked/divine/' + weapon.id,
            title: 'Духовное оружие · ' + weapon.title,
            body: 'Вариант атаки на Средней дистанции. Оружие возвращается после атаки.',
            tags: ['Атака'],
            effects: [],
            weapon: {
              ...weapon,
              id: 'divine/' + weapon.id,
              title: 'Духовное оружие · ' + weapon.title,
              range: 'Средне',
            },
          }))
      : []),
    ...(fighterWeapon?.active
      ? [
          {
            id: 'gear/fighter-strike',
            title: fighterWeapon.title,
            body: fighterWeapon.feature,
            weapon: fighterWeapon,
            tags: ['Атака', 'Рукопашный бой'],
            effects: [plus('Уклонение')],
          },
        ]
      : []),
    ...(bare
      ? [
          {
            id: 'bare-bones/base',
            title: 'Ничего лишнего',
            body: 'Базовые пороги и броня без доспеха',
            tags: [],
            base: {
              'Броня макс.': '3',
              'Значит. урон': String(major + level),
              'Тяж. урон': String(severe + level),
            },
            effects: [plus('Броня макс.', 1, 'Сила')],
          },
        ]
      : []),
    ...(levels && !bare && !equipped('armor')
      ? [
          {
            id: 'advance/thresholds',
            title: 'Уровни без доспеха',
            body: '',
            tags: [],
            effects: [plus('Значит. урон', levels), plus('Тяж. урон', levels)],
          },
        ]
      : []),
    ...cards
      .filter((c) => hero.cards.includes(c.id) && !hero.vault.includes(c.id))
      .map((c) => ({
        id: c.id,
        title: c.title,
        body: c.body,
        ...cardRule(c),
      })),
    ...gear
      .filter((x) => x.active)
      .map((x) => ({
        id: 'gear/' + x.id,
        title: x.title,
        body: x.feature,
        weapon: x.slot === 'armor' ? undefined : x,
        ...active(rules['gear/' + x.id] ?? defaults(x.id, x)),
      })),
    ...(hero.advances ?? []).map((a, i) => ({
      id: 'advance/' + i,
      title: 'Ур. ' + a.level + ' · ' + a.name,
      body: a.choices.join(' · '),
      tags: a.name === 'Кость комбо' ? ['Атака'] : [],
      effects: a.effects,
    })),
  ];
  for (const s of [...base])
    for (const a of running([s])) {
      const id = 'custom/' + s.id + '/' + a.id;
      const effects = a.parts
        .filter((p) => p.kind === 'Бонус')
        .map((p) => plus(p.target, p.amount, p.scale));
      if (effects.length)
        base.push({ id, title: a.name, body: s.title, tags: [], effects });
      a.parts.forEach((p, i) => {
        if (p.kind !== 'Оружие') return;
        const key = id + '/' + i;
        base.push({
          id: key,
          title: p.text,
          body: a.name,
          tags: ['Атака'],
          effects: [],
          weapon: {
            id: key,
            title: p.text,
            slot: 'main',
            tier: '',
            grip: '',
            major: '',
            severe: '',
            score: '',
            active: true,
            feature: a.name,
            trait: p.trait,
            range: p.range,
            damage: p.die,
            type: 'Физический',
          },
        });
      });
    }
  return base;
}
export function calculate(base: Hero['values'], active: Source[]) {
  const values = Object.assign(
    {},
    base,
    ...active.flatMap((s) => (s.base ? [s.base] : [])),
  );
  const lines: { id: string; source: string; target: string; value: number }[] =
    [];
  // Characteristics are resolved first. Their modifiers use raw values to avoid cycles.
  for (const phase of [true, false]) {
    const snapshot = { ...values };
    for (const s of active)
      for (const e of s.effects) {
        if (!targets.includes(e.target) || traits.includes(e.target) !== phase)
          continue;
        if (
          e.condition === 'full-stress' ||
          e.condition === 'full-armor' ||
          e.scale === 'Мастерство'
        )
          continue;
        const value =
          e.amount *
          (e.scale === 'Половина Проворности'
            ? Math.floor(Number(snapshot.Проворность || 0) / 2)
            : e.scale
              ? Number(snapshot[e.scale] || 0)
              : 1);
        lines.push({ id: s.id, source: s.title, target: e.target, value });
        values[e.target] = String(Number(values[e.target] || 0) + value);
      }
  }
  for (const s of active)
    for (const e of s.effects) {
      if (
        e.scale === 'Мастерство' &&
        ['Значит. урон', 'Тяж. урон', 'Уклонение'].includes(e.target)
      ) {
        const value = e.amount * Number(values.Мастерство || 0);
        values[e.target] = String(Number(values[e.target] || 0) + value);
        lines.push({ id: s.id, source: s.title, target: e.target, value });
        continue;
      }
      if (e.condition === 'full-armor') {
        const max = Number(values['Броня макс.'] || 0);
        if (
          max > 0 &&
          Number(values.Броня || 0) >= max &&
          ['Значит. урон', 'Тяж. урон'].includes(e.target)
        ) {
          values[e.target] = String(Number(values[e.target] || 0) + e.amount);
          lines.push({
            id: s.id,
            source: s.title,
            target: e.target,
            value: e.amount,
          });
        }
        continue;
      }
      if (
        e.condition !== 'full-stress' ||
        Number(values.Стресс || 0) < Number(values['Стресс макс.'] || 0) ||
        Number(values['Стресс макс.'] || 0) <= 0
      )
        continue;
      if (e.target !== 'Мастерство') continue;
      values['Мастерство урона'] = String(
        Number(values['Мастерство урона'] || 0) + e.amount,
      );
      lines.push({
        id: s.id,
        source: s.title,
        target: 'Мастерство урона',
        value: e.amount,
      });
    }
  if (
    Number(values.Стресс || 0) >= Number(values['Стресс макс.'] || 0) &&
    Number(values['Стресс макс.'] || 0) > 0
  ) {
    delete values['Кость гибридной формы'];
    return {
      values,
      lines: lines.filter((l) => l.target !== 'Кость гибридной формы'),
    };
  }
  return { values, lines };
}
export const signed = (n: number) => (n >= 0 ? '+' + n : String(n));
export function migrate(h: Hero): Hero {
  const v = { ...h.values };
  for (const [old, key] of [
    ['Ловкость', 'Проворность'],
    ['Владение', 'Мастерство'],
  ]) {
    if (v[old] != null) {
      v[key] ??= v[old];
      delete v[old];
    }
  }
  return {
    ...h,
    values: v,
    gear: h.gear?.map((x) =>
      x.trait === 'Ловкость' ? { ...x, trait: 'Проворность' } : x,
    ),
  };
}
