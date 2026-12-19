import { useState, useEffect } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { deleteHero, heroes, fresh, type Hero } from './model';

export function Roster({
  choose,
  current,
  create,
  replace,
}: {
  choose: (hero: Hero) => void;
  current: string;
  create: () => void;
  replace: (hero: Hero) => void;
}) {
  const [all, set] = useState<Hero[]>([]);
  const [busy, lock] = useState(false);
  const [error, fail] = useState('');
  useEffect(() => {
    void heroes
      .toArray()
      .then(set)
      .catch(() => fail('Не удалось открыть список персонажей'));
  }, []);
  async function remove(h: Hero) {
    if (
      busy ||
      !confirm(
        'Удалить персонажа «' +
          (h.name || 'Без имени') +
          '» (ур. ' +
          h.values.Уровень +
          ')?\n\nЛист исчезнет с этого устройства. Восстановить его можно только из экспортированного файла.',
      )
    )
      return;
    lock(true);
    fail('');
    try {
      const next = await deleteHero(h.id);
      set((prev) => prev.filter((x) => x.id !== h.id));
      if (h.id === current)
        replace(next ?? (await heroes.toCollection().first()) ?? fresh());
    } catch {
      fail('Не удалось удалить персонажа. Проверьте список.');
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <button className="gold" disabled={busy} onClick={create}>
        <Plus />
        Новый персонаж
      </button>
      {error && <small role="alert">{error}</small>}
      {all.map((h) => (
        <div className="rosterEntry" key={h.id}>
          <button disabled={busy || h.id === current} onClick={() => choose(h)}>
            {h.name || 'Без имени'} · Ур. {h.values.Уровень}
            {h.id === current ? ' · открыт' : ''}
          </button>
          <button
            disabled={busy}
            className="removeHero"
            aria-label={
              'Удалить персонажа ' +
              (h.name || 'Без имени') +
              ' · Ур. ' +
              h.values.Уровень
            }
            onClick={() => remove(h)}
          >
            <Trash2 />
            Удалить
          </button>
        </div>
      ))}
    </>
  );
}
