import type { Hero } from './model';

export function remaining(hero: Hero, level: number) {
  if (level <= (hero.startLevel ?? 1)) return 0;
  return (
    2 -
    (hero.advances ?? [])
      .filter((a) => a.level === level)
      .reduce((sum, a) => sum + a.cost, 0)
  );
}

export function undoPlan(hero: Hero, index: number) {
  const log = hero.advances ?? [];
  const entry = log[index];
  if (!entry) throw new Error('Не найдена запись прокачки');
  const rollback = entry.name === 'Новый уровень';
  const advances = log.filter((a, i) =>
    rollback ? a.level < entry.level : i !== index,
  );
  const retained = new Set(advances.flatMap((a) => a.ids ?? []));
  const removed = new Set(
    log
      .filter((a) => !advances.includes(a))
      .flatMap((a) => a.ids ?? [])
      .filter((id) => !retained.has(id)),
  );
  const patch: Partial<Hero> = {
    advances,
    startLevel:
      advances.length || (hero.startLevel ?? 1) > 1
        ? hero.startLevel
        : undefined,
    cards: hero.cards.filter((id) => !removed.has(id)),
    vault: hero.vault.filter((id) => !removed.has(id)),
  };
  if (rollback)
    patch.values = { ...hero.values, Уровень: String(entry.level - 1) };
  const detail = rollback
    ? 'Герой вернётся на уровень ' +
      (entry.level - 1) +
      '. Будут отменены все записи с уровня ' +
      entry.level +
      ' и выше (' +
      (log.length - advances.length) +
      ').'
    : entry.cost
      ? 'На уровень ' +
        entry.level +
        ' вернутся очки (' +
        entry.cost +
        '). Остальные выборы сохранятся.'
      : 'Можно будет выбрать другую бесплатную карту.';
  const cards = hero.cards.filter((id) => removed.has(id)).length;
  return {
    patch,
    level: rollback ? entry.level - 1 : entry.level,
    message:
      'Вы уверены, что хотите отменить «' +
      [entry.name, ...entry.choices].join(' · ') +
      '» (ур. ' +
      entry.level +
      ')?\n' +
      detail +
      (cards
        ? '\nИз колоды и запаса будут убраны полученные карты (' + cards + ').'
        : ''),
  };
}
