import type { Rule } from './rules';

const bonus = (target: string, amount: number) => ({
  target,
  amount,
  scale: '',
});
const attack = (effects: Rule['effects'] = []): Rule => ({
  tags: ['Атака'],
  effects,
});
const guard = (effects: Rule['effects'] = []): Rule => ({
  tags: ['Защита', 'Реакция'],
  effects,
});
const tower = (n: number) =>
  guard([bonus('Броня макс.', n), bonus('Уклонение', -1)]);
const shield = (n: number) => guard([bonus('Броня макс.', n)]);
const paired = (n: number) =>
  attack([bonus('Урон основного оружия вплотную', n)]);
const whip = (): Rule => ({
  ...attack(),
  actions: [
    {
      label: 'Ошеломить кнутом',
      instruction:
        'Примените к противникам вплотную и переместите их на среднюю дистанцию.',
      cost: 'Стресс',
    },
  ],
});

export const offhandPresets: Record<string, Rule> = {
  'gear/tower-shield': tower(2),
  'gear/shortsword': paired(2),
  'gear/round-shield': shield(1),
  'gear/grappler': attack(),
  'gear/small-dagger': paired(2),
  'gear/hand-crossbow': attack(),
  'gear/whip': whip(),
  'gear/returning-axe': attack(),
  'gear/parrying-dagger': { ...guard(), tags: ['Атака', 'Реакция', 'Защита'] },
  'gear/improved-tower-shield': tower(3),
  'gear/improved-shortsword': paired(3),
  'gear/improved-round-shield': shield(2),
  'gear/improved-grappler': attack(),
  'gear/improved-small-dagger': paired(3),
  'gear/improved-hand-crossbow': attack(),
  'gear/improved-whip': whip(),
  'gear/spiked-shield': {
    tags: ['Атака', 'Защита'],
    effects: [
      bonus('Броня макс.', 1),
      bonus('Урон основного оружия вплотную', 1),
    ],
  },
  'gear/buckler': {
    ...guard(),
    actions: [
      {
        label: 'Отклонить атаку',
        instruction:
          'Учтите оставшиеся ячейки брони как бонус к уклонению от этой атаки.',
        cost: 'Броня',
      },
    ],
  },
  'gear/advanced-tower-shield': tower(4),
  'gear/advanced-shortsword': paired(4),
  'gear/advanced-round-shield': shield(3),
  'gear/advanced-grappler': attack(),
  'gear/advanced-small-dagger': paired(4),
  'gear/advanced-hand-crossbow': attack(),
  'gear/advanced-whip': whip(),
  'gear/hand-sling': attack(),
  'gear/powered-gauntlet': {
    ...attack(),
    actions: [
      {
        label: 'Зарядить рукавицу',
        instruction:
          'Прибавьте 1 к Мастерству для текущей атаки основным оружием.',
        cost: 'Стресс',
      },
    ],
  },
  'gear/legendary-tower-shield': tower(5),
  'gear/legendary-shortsword': paired(5),
  'gear/legendary-round-shield': shield(4),
  'gear/legendary-grappler': attack(),
  'gear/legendary-small-dagger': paired(5),
  'gear/legendary-hand-crossbow': attack(),
  'gear/legendary-whip': whip(),
  'gear/knuckle-claws': attack(),
  'gear/primer-shard': attack(),
  'gear/braveshield': {
    ...guard(),
    actions: [
      {
        label: 'Прикрыть союзников',
        instruction: 'Уменьшите тот же урон себе и союзникам вплотную.',
        cost: 'Броня',
      },
    ],
  },
};
