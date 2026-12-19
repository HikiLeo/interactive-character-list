import { useEffect, useState } from 'react';
import { Choice } from './Choice';
import { fresh, traits, type Hero } from './model';
import type { Card } from './catalog';
import type { Item } from './gear';

type Draft = {
  step: number;
  picks: string[];
  values: Hero['values'];
  gear: string[];
};
const key = 'daggerheart-creation';
function initial(): Draft {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch {
    /* Storage is optional */
  }
  return { step: 0, picks: Array(6).fill(''), values: {}, gear: [] };
}
export function Creation({
  cards,
  items,
  finish,
  cancel,
}: {
  cards: Card[];
  items: Item[];
  finish: (h: Hero) => void;
  cancel: () => void;
}) {
  const [draft, save] = useState(initial);
  const { step, picks, values, gear } = draft;
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      /* Storage is optional */
    }
  }, [draft]);
  const klass = cards.find((c) => c.id === picks[0]);
  const kinds = ['class', 'subclass', 'ancestry', 'community'];
  const headings = [
    'Класс',
    'Подкласс',
    'Родословная',
    'Сообщество',
    'Характеристики',
    'Опыты',
    'Снаряжение',
    'Карты домена',
    'Знакомство',
    'Проверка',
  ];
  const domains = klass?.domain.split(' · ') ?? [];
  const domainCards = cards.filter(
    (c) =>
      c.kind === 'domain-card' && c.level === '1' && domains.includes(c.domain),
  );
  const main = items.find((x) => x.id === gear[0]);
  const stat = (s: string) => values[s] ?? '';
  const write = (s: string, v: string) =>
    save({ ...draft, values: { ...values, [s]: v } });
  function pick(i: number, v: string) {
    const next = picks.slice();
    next[i] = v;
    if (i === 0) {
      next[1] = '';
      next[4] = '';
      next[5] = '';
    }
    save({ ...draft, picks: next });
  }
  function choice(
    label: string,
    list: { id: string; title: string }[],
    value: string,
    change: (s: string) => void,
  ) {
    return (
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">Выбрать</option>
        {list.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>
    );
  }
  const statOk =
    traits
      .map((t) => stat(t))
      .sort()
      .join() === ['-1', '0', '0', '1', '1', '2'].join();
  const valid =
    step < 4
      ? !!picks[step]
      : step === 4
        ? statOk
        : step === 7
          ? !!picks[4] && !!picks[5] && picks[4] !== picks[5]
          : true;
  const defense = klass?.body.match(/Уклонение\s+(\d+)/)?.[1];
  const hp = klass?.body.match(/Ячейки Ран\s+(\d+)/i)?.[1];
  function done() {
    const hero = fresh();
    for (let i = 0; i < 4; i++)
      hero.values[headings[i]] =
        cards.find((c) => c.id === picks[i])?.title ?? '';
    Object.assign(hero.values, values, {
      Уклонение: defense ?? hero.values.Уклонение,
      Здоровье: hp ?? hero.values.Здоровье,
      'Здоровье макс.': hp ?? hero.values['Здоровье макс.'],
      'Бонус 1': values['Опыт 1'] ? '2' : '',
      'Бонус 2': values['Опыт 2'] ? '2' : '',
    });
    hero.name = values.Имя?.trim() ?? '';
    hero.cards = picks.filter(Boolean);
    hero.gear = items
      .filter((x) => gear.includes(x.id))
      .map((x) => ({ ...x, active: true }));
    try {
      localStorage.removeItem(key);
    } catch {
      /* Storage is optional */
    }
    finish(hero);
  }
  return (
    <>
      <h2>
        {headings[step]} · {step + 1}/{headings.length}
      </h2>
      {step < 4 && (
        <>
          {choice(
            headings[step],
            cards.filter(
              (c) =>
                c.kind === kinds[step] &&
                (step !== 1 ||
                  (c.info.split(' · ')[0] === 'Основа' &&
                    c.info.split(' · ')[1] === klass?.title)),
            ),
            picks[step],
            (s) => pick(step, s),
          )}
          <article>{cards.find((c) => c.id === picks[step])?.body}</article>
        </>
      )}
      {step === 4 && (
        <>
          <small>Распределите +2, +1, +1, 0, 0 и −1.</small>
          <div className="fields">
            {traits.map((t) => (
              <label key={t}>
                {t}
                <Choice
                  label={t}
                  options={['2', '1', '0', '-1']}
                  value={stat(t)}
                  onChange={(s) => write(t, s)}
                />
              </label>
            ))}
          </div>
          {klass?.id === 'class/playtest-fighter' && (
            <label>
              Характеристика удара бойца
              <Choice
                label="Характеристика удара бойца"
                value={stat('Характеристика удара бойца') || 'Сила'}
                options={traits}
                empty=""
                onChange={(s) => write('Характеристика удара бойца', s)}
              />
            </label>
          )}
        </>
      )}
      {step === 5 && (
        <>
          {['Опыт 1', 'Опыт 2'].map((s) => (
            <label key={s}>
              {s}
              <input
                value={stat(s)}
                onChange={(e) => write(s, e.target.value)}
              />
            </label>
          ))}
          <small>Каждый заполненный опыт получает +2.</small>
        </>
      )}
      {step === 6 &&
        ['main', 'off', 'armor'].map((slot, i) => (
          <label key={slot}>
            {['Основное', 'Вторая рука', 'Доспех'][i]}
            {choice(
              slot,
              items.filter(
                (x) =>
                  x.slot === slot &&
                  x.tier === '1' &&
                  (slot !== 'off' || main?.grip !== 'Двуручное'),
              ),
              gear[i] ?? '',
              (s) => {
                const next = gear.slice();
                next[i] = s;
                if (
                  i === 0 &&
                  items.find((x) => x.id === s)?.grip === 'Двуручное'
                )
                  next[1] = '';
                save({ ...draft, gear: next });
              },
            )}
          </label>
        ))}
      {step === 7 &&
        [4, 5].map((i) => (
          <label key={i}>
            Карта {i - 3}
            {choice(
              'Карта ' + (i - 3),
              domainCards.filter((c) => c.id !== picks[i === 4 ? 5 : 4]),
              picks[i],
              (s) => pick(i, s),
            )}
          </label>
        ))}
      {step === 8 &&
        ['Имя', 'Местоимения', 'Предыстория', 'Связи'].map((s) => (
          <label key={s}>
            {s}
            <input value={stat(s)} onChange={(e) => write(s, e.target.value)} />
          </label>
        ))}
      {step === 9 && (
        <article>
          {values.Имя || 'Герой'} · {klass?.title}
          <p>
            Уровень 1 · Уклонение {defense ?? 10} · Здоровье {hp ?? 6}
          </p>
          {cards
            .filter((c) => picks.includes(c.id))
            .map((c) => (
              <p key={c.id}>{c.title}</p>
            ))}
        </article>
      )}
      <div className="row">
        <button
          onClick={() => (step ? save({ ...draft, step: step - 1 }) : cancel())}
        >
          {step ? 'Назад' : 'Закрыть'}
        </button>
        <button
          className="gold"
          disabled={!valid}
          onClick={() =>
            step === 9 ? done() : save({ ...draft, step: step + 1 })
          }
        >
          {step === 9 ? 'Создать героя' : 'Далее'}
        </button>
      </div>
    </>
  );
}
