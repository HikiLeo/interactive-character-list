import { z } from 'zod';
import { useEffect, useState } from 'react';
import fallback from './equipment.json';
import { settings, type Hero } from './model';
export const slots = { main: 'Основное', off: 'Вторая рука', armor: 'Доспехи' };
const str = z.string();
export const itemSchema = z.object({
  image: str
    .regex(
      /^https:\/\/(?:(?:ru\.)?daggerheart\.su\/image\/|i\.imgur\.com\/[A-Za-z0-9]+\.(?:jpeg|jpg|png|webp)$)/,
    )
    .optional(),
  id: str.min(1),
  title: str.min(1),
  slot: z.enum(['main', 'off', 'armor']),
  tier: str,
  damage: str,
  type: str,
  trait: str,
  range: str,
  grip: str,
  major: str,
  severe: str,
  score: str,
  feature: str,
  custom: z.boolean().optional(),
  active: z.boolean().optional(),
});
export type Item = z.infer<typeof itemSchema>;
export type Slot = Item['slot'];
export function blank(slot: Slot): Item {
  return {
    id: crypto.randomUUID(),
    slot,
    title: '',
    tier: '1',
    damage: '',
    type: 'Физический',
    trait: 'Проворность',
    range: 'Вплотную',
    grip: 'Одноручное',
    major: '',
    severe: '',
    score: '',
    feature: '',
    custom: true,
  };
}
export function legacy(v: Hero['values']) {
  const items: Item[] = [];
  for (const slot of ['main', 'off', 'armor'] as const) {
    const armor = slot === 'armor';
    const title =
      v[
        armor
          ? 'Доспех'
          : slot === 'main'
            ? 'Основное оружие'
            : 'Дополнительное оружие'
      ];
    const damage =
      v[slot === 'main' ? 'Атака и урон' : 'Атака и урон второй руки'];
    if (!title && !(armor ? v.Свойства : damage)) continue;
    const base = (key: string) =>
      String(Math.max(0, Number(v[key] || 0) - Number(v.Уровень || 0)));
    items.push({
      ...blank(slot),
      id: 'legacy-' + slot,
      title: title || slots[slot],
      active: true,
      trait: '',
      range: '',
      grip: '',
      type: '',
      tier: '',
      damage: armor ? '' : damage || '',
      feature: armor ? v.Свойства || '' : '',
      major: base('Значит. урон'),
      severe: base('Тяж. урон'),
      score: v['Броня макс.'] || '0',
    });
  }
  return items;
}
export function equip(items: Item[], item: Item, active: boolean) {
  const rest = items
    .filter((x) => x.id !== item.id)
    .map((x) => {
      const conflict =
        x.slot === item.slot ||
        (item.slot === 'main' &&
          item.grip === 'Двуручное' &&
          x.slot === 'off') ||
        (item.slot === 'off' && x.slot === 'main' && x.grip === 'Двуручное');
      return active && conflict ? { ...x, active: false } : x;
    });
  return [...rest, { ...item, active }];
}
export function armorValues(
  v: Hero['values'],
  items: Item[],
): Record<string, string> {
  const armor = items.find((x) => x.active && x.slot === 'armor');
  if (!armor) return {};
  const level = Number(v.Уровень || 0);
  return {
    'Значит. урон': String(Number(armor.major) + level),
    'Тяж. урон': String(Number(armor.severe) + level),
    'Броня макс.': armor.score,
  };
}
const builtIn = itemSchema.array().parse(fallback);
export function useEquipment(version: number) {
  const [items, set] = useState(builtIn);
  const [status, report] = useState('Обновление…');
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function run() {
      report('Обновление…');
      const cache = await settings.get('equipment-v2').catch(() => undefined);
      if (signal.aborted) return;
      if (cache) set(cache.items);
      try {
        const res = await fetch('/api/cards/equipment', {
          signal,
          cache: 'no-store',
        });
        if (!res.ok) throw Error();
        const items = itemSchema
          .array()
          .min(1)
          .parse(await res.json());
        if (signal.aborted) return;
        set(items);
        report('Обновлено с ru.daggerheart.su');
        await settings
          .put({ key: 'equipment-v2', items })
          .catch(() => report('Кэш не сохранён'));
      } catch {
        if (!signal.aborted) report('Снаряжение из резерва');
      }
    }
    void run();
    return () => controller.abort();
  }, [version]);
  return { items, status };
}
export function inventory(hero: Hero, catalog: Item[]) {
  const saved = hero.gear ?? legacy(hero.values);
  const result = saved.map((x) =>
    x.custom
      ? x
      : { ...(catalog.find((c) => c.id === x.id) ?? x), active: x.active },
  );
  if (
    result.some((x) => x.active && x.slot === 'main' && x.grip === 'Двуручное')
  )
    return result.map((x) => (x.slot === 'off' ? { ...x, active: false } : x));
  return result;
}
