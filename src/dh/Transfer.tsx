import { extras } from './rules';
import { useRef, useState } from 'react';
import { z } from 'zod';
import { schema, type Card } from './catalog';
import type { Hero } from './model';
import { itemSchema } from './gear';
const format = extras.extend({
  format: z.literal('dhhero'),
  version: z.literal(1),
  gear: itemSchema.array().optional(),
  name: z.string(),
  values: z.record(z.string(), z.string()),
  cards: z.array(z.string()),
  vault: z.array(z.string()),
  custom: z.array(schema),
  snapshots: z.array(schema),
});
export function Transfer({
  hero,
  cards,
  choose,
}: {
  hero: Hero;
  cards: Card[];
  choose: (hero: Hero) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, fail] = useState('');
  function download() {
    const snapshots = cards
      .filter(
        (c) =>
          hero.cards.includes(c.id) && !hero.custom?.some((x) => x.id === c.id),
      )
      .map(({ image, ...card }) => card);
    const data = {
      ...hero,
      gear: hero.gear?.map(({ image, ...item }) => item),
      format: 'dhhero',
      version: 1,
      custom: (hero.custom ?? []).map(({ image, ...card }) => card),
      snapshots,
    };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    );
    link.download =
      (hero.name.trim() || 'Daggerheart')
        .replace(/[^\p{L}\p{N} _-]/gu, '_')
        .slice(0, 80) + '.dhhero';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  async function upload(file: File) {
    try {
      const {
        name,
        values,
        cards,
        vault,
        custom,
        snapshots,
        gear,
        rules,
        advances,
        startLevel,
        dimLight,
        modes,
      } = format.parse(JSON.parse(await file.text()));
      const available = new Set([...custom, ...snapshots].map((c) => c.id));
      if (
        cards.some((id) => !available.has(id)) ||
        vault.some((id) => !cards.includes(id))
      )
        throw Error();
      choose({
        rules,
        advances,
        startLevel,
        dimLight,
        modes,
        gear,
        id: crypto.randomUUID(),
        name,
        values,
        cards,
        vault,
        custom,
        snapshots,
      });
    } catch {
      fail('Не удалось прочитать героя. Проверьте файл .dhhero.');
    }
  }
  return (
    <>
      <div className="row">
        <button onClick={download}>Экспорт .dhhero</button>
        <input
          hidden
          type="file"
          ref={input}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void upload(file);
          }}
        />
        <button onClick={() => input.current?.click()}>Импорт</button>
      </div>
      <small>Импорт создаёт отдельного персонажа.</small>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
