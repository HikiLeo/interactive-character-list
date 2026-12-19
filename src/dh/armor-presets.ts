import type { Rule } from './rules';

const bonus = (target: string, amount: number) => ({
  target,
  amount,
  scale: '',
});
const armor = (effects: Rule['effects'] = [], tags: string[] = []): Rule => ({
  tags: ['Защита', ...tags],
  effects,
});
const flexible = () => armor([bonus('Уклонение', 1)]);
const heavy = () => armor([bonus('Уклонение', -1)]);
const veryHeavy = () =>
  armor([bonus('Уклонение', -2), bonus('Проворность', -1)]);

export const armorPresets: Record<string, Rule> = {
  'gear/leather-armor': armor(),
  'gear/gambeson-armor': flexible(),
  'gear/chainmail-armor': heavy(),
  'gear/full-plate-armor': veryHeavy(),
  'gear/irontree-breastplate-armor': armor(
    ['Значит. урон', 'Тяж. урон'].map((target) => ({
      ...bonus(target, 2),
      condition: 'full-armor',
    })),
  ),
  'gear/harrowbone-armor': armor([], ['Реакция']),
  'gear/runetan-floating-armor': {
    ...armor([], ['Реакция']),
    actions: [
      {
        label: 'Дать атакующему помеху',
        instruction: 'Примените, когда атака направлена против вас.',
        cost: 'Броня',
      },
    ],
  },
  'gear/improved-leather-armor': armor(),
  'gear/improved-gambeson-armor': flexible(),
  'gear/elundrian-chain-armor': armor([], ['Реакция']),
  'gear/rosewild-armor': {
    ...armor([], ['Поддержка']),
    actions: [
      {
        label: 'Заменить расход Надежды',
        instruction: 'Оплатите текущую трату Надежды одной ячейкой брони.',
        cost: 'Броня',
      },
    ],
  },
  'gear/tyris-soft-armor': armor([], ['Исследование']),
  'gear/improved-chainmail-armor': heavy(),
  'gear/improved-full-plate-armor': veryHeavy(),
  'gear/dragonscale-armor': armor([], ['Реакция']),
  'gear/bellamoi-fine-armor': armor([bonus('Влияние', 1)], ['Социалка']),
  'gear/advanced-leather-armor': armor(),
  'gear/advanced-gambeson-armor': flexible(),
  'gear/spiked-plate-armor': armor([bonus('Доп. d4 вплотную', 1)], ['Атака']),
  'gear/bladefare-armor': armor(),
  'gear/monetts-cloak': armor(),
  'gear/advanced-chainmail-armor': heavy(),
  'gear/advanced-full-plate-armor': veryHeavy(),
  'gear/runes-of-fortification': armor([], ['Реакция']),
  'gear/full-fortified-armor': armor([], ['Реакция']),
  'gear/channeling-armor': armor([], ['Атака', 'Поддержка']),
  'gear/legendary-leather-armor': armor(),
  'gear/legendary-gambeson-armor': flexible(),
  'gear/veritas-opal-armor': armor([], ['Социалка', 'Исследование']),
  'gear/emberwoven-armor': armor([], ['Реакция']),
  'gear/legendary-chainmail-armor': heavy(),
  'gear/legendary-full-plate-armor': veryHeavy(),
  'gear/dunamis-silkchain': {
    ...armor([], ['Реакция']),
    actions: [
      {
        label: 'Уклониться от наступающей атаки',
        instruction:
          'Бросьте d4 и прибавьте его к уклонению только от этой атаки.',
        cost: 'Броня',
      },
    ],
  },
  'gear/savior-chainmail': armor(
    [
      'Проворность',
      'Сила',
      'Искусность',
      'Инстинкт',
      'Влияние',
      'Знание',
      'Уклонение',
    ].map((target) => bonus(target, -1)),
  ),
};
