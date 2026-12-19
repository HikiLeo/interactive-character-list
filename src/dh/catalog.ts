import { useEffect, useState } from 'react';
import { z } from 'zod';
import fallback from './cards.json';
import { kinds, settings, type Hero } from './model';
export const schema = z.object({
  image: z
    .string()
    .regex(
      /^https:\/\/(?:(?:ru\.)?daggerheart\.su\/image\/|i\.imgur\.com\/[A-Za-z0-9]+\.(?:jpeg|jpg|png|webp)$)/,
    )
    .optional(),
  id: z.string().min(1),
  kind: z.enum(Object.keys(kinds)),
  title: z.string().trim().min(1),
  info: z.string(),
  body: z.string(),
  path: z.string().regex(/^(?:\/[a-z-]+\/[a-zA-Z0-9_-]+)?$/),
  domain: z.string(),
  level: z.string(),
});
export type Card = z.infer<typeof schema>;
export function merge(...sets: Card[][]) {
  return [...new Map(sets.flat().map((c) => [c.id, c])).values()];
}
export function resolveCards(hero: Hero, live: Card[]) {
  return merge(hero.snapshots ?? [], live, hero.custom ?? []);
}
export function useCatalog() {
  const [cards, set] = useState<Card[]>(fallback);
  const [version, refresh] = useState(0);
  const [status, report] = useState('Обновление…');
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function run() {
      report('Обновление…');
      const cache = await settings.get('catalog').catch(() => undefined);
      if (signal.aborted) return;
      let current = merge(fallback, cache?.cards ?? []);
      set(current);
      const results = await Promise.allSettled(
        Object.keys(kinds).map(async (kind) => {
          const res = await fetch('/api/cards/' + kind, {
            cache: 'no-store',
            signal,
          });
          if (!res.ok) throw Error();
          const items = z
            .array(schema)
            .min(1)
            .parse(await res.json());
          if (signal.aborted) return;
          current = merge(current, items);
          set(current);
        }),
      );
      if (signal.aborted) return;
      const failed = results.filter((r) => r.status === 'rejected').length;
      report(
        failed
          ? 'Из резерва · разделов ' + failed
          : 'Обновлено с ru.daggerheart.su',
      );
      await settings
        .put({ key: 'catalog', cards: current })
        .catch(() => report('Кэш не сохранён'));
    }
    void run();
    return () => controller.abort();
  }, [version]);
  return { cards, status, refresh: () => refresh((n) => n + 1) };
}
