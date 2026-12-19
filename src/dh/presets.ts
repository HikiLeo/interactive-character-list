import type { Rule } from './rules';
import { armorPresets } from './armor-presets.ts';
import { offhandPresets } from './offhand-presets.ts';
import { mainPresets } from './main-presets.ts';
import { ancestryPresets } from './ancestry-presets.ts';
import { communityPresets } from './community-presets.ts';
import { classPresets } from './class-presets.ts';
import { subclassPresets } from './subclass-presets.ts';
import { domainPresets } from './domain-presets.ts';

// Stable IDs from cards.json and "gear/" + equipment.json IDs.
// Only encode effects that the engine can apply without guessing a condition.
export const presets: Record<string, Rule> = {
  ...armorPresets,
  ...offhandPresets,
  ...mainPresets,
  ...ancestryPresets,
  ...communityPresets,
  ...classPresets,
  ...domainPresets,
  'ancestry/giant': {
    tags: [],
    effects: [{ target: 'Здоровье макс.', amount: 1, scale: '' }],
  },
  'ancestry/human': {
    tags: [],
    effects: [{ target: 'Стресс макс.', amount: 1, scale: '' }],
  },
  'ancestry/simiah': {
    tags: ['Защита'],
    effects: [{ target: 'Уклонение', amount: 1, scale: '' }],
  },
  'ancestry/earthkin': {
    tags: ['Защита'],
    effects: ['Броня макс.', 'Значит. урон', 'Тяж. урон'].map((target) => ({
      target,
      amount: 1,
      scale: '',
    })),
  },
  'subclass/vengeance-foundation': {
    tags: [],
    effects: [{ target: 'Стресс макс.', amount: 1, scale: '' }],
  },
  'subclass/school-of-war-foundation': {
    tags: [],
    effects: [{ target: 'Здоровье макс.', amount: 1, scale: '' }],
  },
  'subclass/playtest-juggernaut-foundation': {
    tags: ['Защита', 'Атака'],
    effects: [{ target: 'Тяж. урон', amount: 3, scale: '' }],
  },
  'subclass/winged-sentinel-mastery': {
    tags: ['Защита'],
    effects: [{ target: 'Тяж. урон', amount: 4, scale: '' }],
  },
  'subclass/nightwalker-mastery': {
    tags: ['Защита', 'Исследование'],
    effects: [{ target: 'Уклонение', amount: 1, scale: '' }],
  },
  'domain-card/armorer': {
    tags: ['Защита', 'Поддержка'],
    effects: [
      { target: 'Броня макс.', amount: 1, scale: '', condition: 'armored' },
    ],
  },
  'domain-card/shadowhunter': {
    tags: ['Защита', 'Атака', 'Исследование'],
    effects: [
      { target: 'Уклонение', amount: 1, scale: '', condition: 'dim-light' },
    ],
  },
  'domain-card/voice-of-reason': {
    tags: ['Атака', 'Социалка'],
    effects: [
      { target: 'Мастерство', amount: 1, scale: '', condition: 'full-stress' },
    ],
  },
  'domain-card/body-basher': {
    tags: ['Атака'],
    effects: [{ target: 'Урон вплотную', amount: 1, scale: 'Сила' }],
  },
};
Object.assign(presets, subclassPresets);
