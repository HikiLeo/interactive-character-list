import type { Rule } from './rules';

// Stable IDs from cards.json and "gear/" + equipment.json IDs.
// Only encode effects that the engine can apply without guessing a condition.
export const presets: Record<string, Rule> = {
  'domain-card/body-basher': {
    tags: ['Атака'],
    effects: [{ target: 'Урон вплотную', amount: 1, scale: 'Сила' }],
  },
};
