import { useState } from 'react';
import { fresh, traits, kinds, type Hero } from './model';
import { rankOf, sources, calculate } from './rules';
import { armorValues, type Item } from './gear';
import type { Card } from './catalog';
import { placeCards } from './hand';

export function Paper({
  cards,
  items,
  finish,
}: {
  cards: Card[];
  items: Item[];
  finish: (h: Hero) => void;
}) {
  const [base] = useState(fresh);
  const [values, set] = useState<Record<string, string>>({});
  const [ids, pick] = useState<string[]>([]);
  const [query, search] = useState('');
  const [reserve, store] = useState<string[]>([]);
  const [gear, wear] = useState<Item[]>([]);
  const [page, go] = useState(0);
  const level = Number(values.Уровень || 1),
    rank = rankOf(level);
  const selected = cards.filter((c) => ids.includes(c.id));
  const klass = selected.find((c) => c.kind === 'class');
  const fighter = klass?.id === 'class/playtest-fighter';
  const h: Hero = {
    ...base,
    name: values.Имя || '',
    startLevel: level,
    gear: [
      ...gear,
      ...items
        .filter(
          (g) => reserve.includes(g.id) && !gear.some((x) => x.id === g.id),
        )
        .map((g) => ({ ...g, active: false })),
    ],
    ...placeCards(base, cards, ids),
    values: {
      ...base.values,
      Мастерство: String(rank),
      ...values,
    },
  };
  for (const c of selected)
    if (c.kind !== 'domain-card' && Object.hasOwn(kinds, c.kind))
      h.values[kinds[c.kind as keyof typeof kinds]] = c.title;
  for (let i = 1; i <= 5; i++)
    if (values['Опыт ' + i])
      h.values['Бонус ' + i] = values['Бонус ' + i] || '2';
  h.values.Здоровье = h.values['Здоровье макс.'];
  if (fighter && values['Кость комбо на старте'])
    h.values['Кость комбо на старте'] = String(
      Math.min(rank - 1, Number(values['Кость комбо на старте'])),
    );
  const result = calculate(
    { ...h.values, ...armorValues(h.values, gear) },
    sources(h, cards, gear),
  );
  function write(k: string, v: string) {
    set({ ...values, [k]: v });
  }
  function field(k: string, numeric = true) {
    return (
      <label key={k}>
        {k}
        <input
          type={numeric ? 'number' : 'text'}
          value={h.values[k] ?? ''}
          onChange={(e) => write(k, e.target.value)}
        />
      </label>
    );
  }
  const domains = cards.filter(
    (c) =>
      c.kind === 'domain-card' &&
      Number(c.level) <= level &&
      (!klass || klass.domain.split(' · ').includes(c.domain)),
  );
  const names = [
    'Персонаж',
    'Параметры',
    'Карты',
    'Снаряжение',
    'Опыт',
    'Проверка',
  ];
  return (
    <>
      <strong>
        {page + 1}/6 · {names[page]}
      </strong>
      {page === 0 && (
        <>
          <div className="fields">
            {field('Имя', false)}
            {field('Местоимения', false)}
          </div>
          <label>
            Уровень
            <select
              value={level}
              onChange={(e) => {
                write('Уровень', e.target.value);
                pick(
                  ids.filter(
                    (id) =>
                      !id.startsWith('domain-card/') &&
                      !id.startsWith('subclass/'),
                  ),
                );
              }}
            >
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          {(['class', 'subclass', 'ancestry', 'community'] as const).map(
            (kind) => (
              <label key={kind}>
                {kinds[kind]}
                <select
                  value={selected.find((c) => c.kind === kind)?.id || ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    pick([
                      ...selected
                        .filter(
                          (c) =>
                            c.kind !== kind &&
                            (kind !== 'class' ||
                              !['subclass', 'domain-card'].includes(c.kind)),
                        )
                        .map((c) => c.id),
                      ...(id ? [id] : []),
                    ]);
                  }}
                >
                  <option value="">—</option>
                  {cards
                    .filter(
                      (c) =>
                        c.kind === kind &&
                        (kind !== 'subclass' ||
                          (c.info.startsWith('Основа') &&
                            c.info.split(' · ')[1] === klass?.title)),
                    )
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                </select>
              </label>
            ),
          )}
          {selected
            .filter((c) => c.kind === 'subclass' && c.info.startsWith('Основа'))
            .map((c) =>
              cards
                .filter(
                  (x) =>
                    x.kind === 'subclass' &&
                    x.title === c.title &&
                    x.id !== c.id &&
                    rank >= (x.info.startsWith('Мастерство') ? 4 : 3),
                )
                .map(check),
            )}
        </>
      )}
      {page === 1 && (
        <>
          <small>
            Введите базу с учётом прокачки, без бонусов карт и снаряжения.
            Сверьте итог на последнем шаге.
          </small>
          <div className="fields">
            {[
              ...traits,
              'Уклонение',
              'Мастерство',
              'Здоровье макс.',
              'Стресс макс.',
              'Значит. урон',
              'Тяж. урон',
            ].map((k) => field(k))}
          </div>
          {fighter && (
            <>
              <label>
                Характеристика удара бойца
                <select
                  value={values['Характеристика удара бойца'] || 'Сила'}
                  onChange={(e) =>
                    write('Характеристика удара бойца', e.target.value)
                  }
                >
                  {traits.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Кость комбо
                <select
                  value={h.values['Кость комбо на старте'] || 0}
                  onChange={(e) =>
                    write('Кость комбо на старте', e.target.value)
                  }
                >
                  {[4, 6, 8, 10].slice(0, rank).map((d, i) => (
                    <option key={d} value={i}>
                      d{d}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </>
      )}
      {page === 2 && (
        <>
          <small>Первые пять выбранных карт в руке, остальные в запасе.</small>
          <input
            type="search"
            placeholder="Поиск по названию"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {domains
            .filter((c) =>
              c.title.toLowerCase().includes(query.toLowerCase().trim()),
            )
            .map(check)}
        </>
      )}
      {page === 3 && (
        <>
          {(['armor', 'main', 'off'] as const).map((slot) => (
            <label key={slot}>
              {{ armor: 'Доспехи', main: 'Основное', off: 'Вторая рука' }[slot]}
              <select
                disabled={
                  slot === 'off' &&
                  gear.some((g) => g.slot === 'main' && g.grip === 'Двуручное')
                }
                value={gear.find((g) => g.slot === slot)?.id || ''}
                onChange={(e) => {
                  const item = items.find((g) => g.id === e.target.value);
                  wear([
                    ...gear.filter(
                      (g) =>
                        g.slot !== slot &&
                        !(g.slot === 'off' && item?.grip === 'Двуручное'),
                    ),
                    ...(item ? [{ ...item, active: true }] : []),
                  ]);
                }}
              >
                <option value="">
                  {fighter && slot === 'main' ? 'Без оружия · Удар бойца' : '—'}
                </option>
                {items
                  .filter((g) => g.slot === slot)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
              </select>
            </label>
          ))}
          <label>
            Запасное оружие
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) store([...reserve, e.target.value]);
              }}
            >
              <option value="">＋ Добавить в запас</option>
              {items
                .filter(
                  (g) =>
                    g.slot !== 'armor' &&
                    !reserve.includes(g.id) &&
                    !gear.some((x) => x.id === g.id),
                )
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
            </select>
          </label>
          {h.gear
            ?.filter((x) => !x.active)
            .map((g) => (
              <button
                key={g.id}
                onClick={() => store(reserve.filter((id) => id !== g.id))}
              >
                {g.title} · убрать из запаса
              </button>
            ))}
          <small>При выборе доспеха пороги рассчитываются с уровнем.</small>
        </>
      )}
      {page === 4 &&
        Array.from({ length: rank + 1 }, (_, i) => (
          <div className="row" key={i}>
            {field('Опыт ' + (i + 1), false)}
            {field('Бонус ' + (i + 1))}
          </div>
        ))}
      {page === 5 && (
        <>
          <b>
            {h.name} · Ур. {level} · {klass?.title}
          </b>
          <div className="fields">
            {[
              ...traits,
              'Уклонение',
              'Мастерство',
              'Значит. урон',
              'Тяж. урон',
              'Здоровье макс.',
              'Броня макс.',
            ].map((k) => (
              <span key={k}>
                {k} · {result.values[k] || 0}
              </span>
            ))}
          </div>
          {result.lines.map((l, i) => (
            <small key={i}>
              {l.source} · {l.target} {l.value > 0 ? '+' : ''}
              {l.value}
            </small>
          ))}
          <small>
            В запасе карт · {h.vault.length}. Прошлые уровни уже учтены. Текущие
            ресурсы отметьте на главном экране.
          </small>
        </>
      )}
      <div className="row paperNav">
        {page > 0 && (
          <button
            onClick={(e) => {
              e.currentTarget.closest('.content')?.scrollTo(0, 0);
              go(page - 1);
            }}
          >
            Назад
          </button>
        )}
        <button
          className="gold"
          onClick={(e) => {
            e.currentTarget.closest('.content')?.scrollTo(0, 0);
            if (page === 5) finish(h);
            else go(page + 1);
          }}
        >
          {page === 5 ? 'Создать героя' : 'Далее'}
        </button>
      </div>
    </>
  );
  function check(c: Card) {
    return (
      <button
        key={c.id}
        aria-pressed={ids.includes(c.id)}
        onClick={() =>
          pick(
            ids.includes(c.id)
              ? ids.filter((id) => id !== c.id)
              : [...ids, c.id],
          )
        }
      >
        {ids.includes(c.id) ? '✓ ' : ''}
        {c.title} · {c.level ? 'Ур. ' + c.level : c.info.split(' · ')[0]}
        {h.vault.includes(c.id) ? ' · запас' : ''}
      </button>
    );
  }
}
