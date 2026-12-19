import type { Extras } from './rules';
import type { Card } from './catalog';
import Dexie from 'dexie';
export const traits = [
  'Проворность',
  'Сила',
  'Искусность',
  'Инстинкт',
  'Влияние',
  'Знание',
];
export const resources = ['Здоровье', 'Стресс', 'Надежда', 'Броня'];
export const combat = ['Уклонение', 'Значит. урон', 'Тяж. урон', 'Мастерство'];
export const kinds = {
  class: 'Класс',
  subclass: 'Подкласс',
  ancestry: 'Родословная',
  community: 'Сообщество',
  'domain-card': 'Домен',
};
export interface Hero extends Extras {
  gear?: import('./gear').Item[];
  id: string;
  name: string;
  values: Record<string, string>;
  cards: string[];
  vault: string[];
  custom?: Card[];
  snapshots?: Card[];
}
export type Editor = { hero: Hero; update: (patch: Partial<Hero>) => void };
export function fresh(): Hero {
  return {
    id: crypto.randomUUID(),
    name: '',
    values: {
      Уровень: '1',
      Здоровье: '6',
      Надежда: '2',
      Мастерство: '1',
      Уклонение: '10',
      'Значит. урон': '7',
      'Тяж. урон': '13',
      ...Object.fromEntries(
        resources.map((k) => [k + ' макс.', k === 'Броня' ? '3' : '6']),
      ),
    },
    cards: [],
    vault: [],
  };
}
const db = new Dexie('daggerheart');
db.version(1).stores({ heroes: 'id', settings: 'key' });
export const settings = db.table('settings');
export const heroes = db.table<Hero>('heroes');
export async function restore() {
  const last = await db.table('settings').get('last');
  return (
    (last && (await heroes.get(last.id))) ??
    (await heroes.toCollection().first()) ??
    fresh()
  );
}
export function save(hero: Hero) {
  return db.transaction('rw', db.tables, async () => {
    await heroes.put(hero);
    await db.table('settings').put({ key: 'last', id: hero.id });
  });
}

export function deleteHero(id: string) {
  return db.transaction('rw', db.tables, async () => {
    await heroes.delete(id);
    const last = await settings.get('last');
    if (last?.id !== id) return;
    const next = await heroes.toCollection().first();
    if (next) await settings.put({ key: 'last', id: next.id });
    else await settings.delete('last');
    return next;
  });
}
