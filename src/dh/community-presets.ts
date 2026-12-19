import type { Rule } from './rules';

const helps = (...tags: string[]): Rule => ({ tags, effects: [] });
const tracker = (
  label: string,
  reset: 'short' | 'long' | 'session',
): Rule['counter'] => ({ label, max: 1, value: 0, reset });
export const communityPresets: Record<string, Rule> = {
  'community/highborne': helps('Социалка'),
  'community/warborne': {
    ...helps('Реакция'),
    counter: tracker('Держать лицо', 'session'),
    actions: [
      {
        label: 'Держать лицо',
        instruction: 'Используйте вместо отметки Стресса.',
        cost: 'Надежда',
        track: true,
      },
    ],
  },
  'community/ridgeborne': helps('Исследование'),
  'community/orderborne': {
    ...helps('Исследование', 'Реакция'),
    counter: tracker('Приверженец', 'short'),
  },
  'community/reborne': helps('Социалка', 'Исследование'),
  'community/wanderborne': {
    ...helps('Исследование', 'Поддержка'),
    counter: tracker('Сумка кочевника', 'session'),
    linkedItems: ['Сумка кочевника'],
    actions: [
      {
        label: 'Достать предмет из сумки',
        instruction: 'Согласуйте с Мастером обычный предмет для этой ситуации.',
        cost: 'Надежда',
        track: true,
      },
    ],
  },
  'community/slyborne': helps('Социалка', 'Исследование'),
  'community/wildborne': helps('Исследование'),
  'community/frostborne': helps('Защита', 'Поддержка'),
  'community/seaborne': helps('Социалка', 'Исследование', 'Реакция'),
  'community/loreborne': helps('Исследование', 'Социалка'),
  'community/freeborne': {
    ...helps('Реакция'),
    counter: tracker('Неукротимость', 'session'),
  },
  'community/underborne': helps('Исследование'),
  'community/duneborne': helps('Поддержка'),
  'community/hearthborne': {
    ...helps('Поддержка'),
    counter: tracker('Сплоченные', 'long'),
  },
};
