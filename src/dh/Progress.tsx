import { useState } from 'react';
import { traits, type Editor } from './model';
import { Choice } from './Choice';
import { EffectInput } from './Effects';
import { plus, rankOf, type Advance } from './rules';
import { Changes } from './Totals';
import type { Card } from './catalog';
const boosts = [
  'Две характеристики',
  'Здоровье макс.',
  'Стресс макс.',
  'Два опыта',
  'Карта домена',
  'Уклонение',
  'Улучшение подкласса',
  'Мастерство',
  'Мультикласс',
  'Кость комбо',
  'Свой вариант',
];
const limits = [3, 2, 2, 1, 1, 1, 1, 1, 1, 1, Infinity];
export function Progress({ hero, update, cards }: Editor & { cards: Card[] }) {
  const level = Number(hero.values.Уровень || 1);
  const rank = rankOf(level);
  const log = hero.advances ?? [];
  const current = log.filter((a) => a.level === level);
  const left =
    level === 1 || (!current.length && hero.startLevel === level)
      ? 0
      : 2 - current.reduce((s, a) => s + a.cost, 0);
  const [index, pick] = useState(0);
  const [a, first] = useState('');
  const [b, second] = useState('');
  const [note, write] = useState('');
  const [chosenRank, chooseRank] = useState(0);
  const [domain, filter] = useState('');
  const [custom, set] = useState<Advance['effects']>([]);
  const names = boosts[index];
  const cost = index === 7 || index === 8 ? 2 : 1;
  const used = log
    .filter((x) => rankOf(x.level) === rank && x.name === boosts[0])
    .flatMap((x) => x.choices);
  const combo = log.filter((x) => x.name === boosts[9]).length;
  const ranks = boosts.map((name, i) => {
    const valid: number[] = [];
    for (let r = rank; r >= (i >= 9 ? rank : i >= 6 ? 3 : 2); r--) {
      const spent = log.filter((x) => x.rank === r);
      if (i === 8 && log.some((x) => x.name === boosts[8])) continue;
      if (
        (i === 6 || i === 8) &&
        spent.some((x) => x.name === boosts[i === 6 ? 8 : 6])
      )
        continue;
      if (spent.filter((x) => x.name === name).length < limits[i])
        valid.push(r);
    }
    return valid;
  });
  const options = ranks.map((rs, i) =>
    i === index && rs.includes(chosenRank) ? chosenRank : rs[0],
  );
  const domains = [
    ...new Set(
      cards.filter((c) => c.kind === 'domain-card').map((c) => c.domain),
    ),
  ];
  const secondClass = cards.find((c) => c.id === a && c.kind === 'class');
  const multi = log.find((x) => x.name === boosts[8]);
  const pair = index === 0 || index === 3;
  const list =
    index === 0
      ? traits.filter((x) => !used.includes(x))
      : Array.from({ length: rank + 1 }, (_, i) => 'Бонус ' + (i + 1));
  const free = index === 11;
  const card = [4, 6, 8, 11].includes(index);
  const available = cards.filter(
    (c) =>
      !hero.cards.includes(c.id) &&
      (index === 4 || free
        ? c.kind === 'domain-card' &&
          (!domain || domain === c.domain) &&
          Number(c.level) <=
            Math.min(level, (free ? rank : options[index]) * 3 - 2)
        : index === 6
          ? c.kind === 'subclass' &&
            !c.info.includes('Основа') &&
            (rank === 4 || !c.info.startsWith('Мастерство'))
          : c.kind === 'class' && c.title !== hero.values.Класс),
  );
  function reset() {
    chooseRank(0);
    filter('');
    first('');
    second('');
    write('');
    set([]);
  }
  function record(entry: Advance, ids: string[] = []) {
    update({
      startLevel: hero.startLevel ?? level,
      values: { ...hero.values, Уровень: String(entry.level) },
      advances: [...log, { ...entry, ids }],
      cards: [...hero.cards, ...ids],
    });
    reset();
    pick(0);
  }
  function next() {
    const n = level + 1,
      r = rankOf(n);
    const effects = [2, 5, 8].includes(n)
      ? [plus('Мастерство'), plus('Бонус ' + (r + 1), 2)]
      : [];
    record({
      name: 'Новый уровень',
      level: n,
      rank: r,
      choices: [],
      cost: 0,
      effects,
    });
  }
  function take() {
    const effects = pair
      ? [plus(a), plus(b)]
      : index === 10
        ? custom
        : [1, 2, 5, 7].includes(index)
          ? [plus(names)]
          : [];
    const ids = card ? [a, ...(b ? [b] : [])] : [];
    const choices = pair
      ? [a, b]
      : card
        ? [
            ...ids.map((id) => cards.find((c) => c.id === id)!.title),
            ...(index === 8 ? [domain] : []),
          ]
        : index === 10
          ? [note]
          : [];
    record(
      {
        name: free ? 'Карта за уровень' : names,
        level,
        rank: free ? rank : options[index],
        choices,
        cost: free ? 0 : cost,
        effects,
      },
      ids,
    );
  }
  const last = log.at(-1);
  const freeDue =
    current.some((x) => x.name === 'Новый уровень') &&
    !current.some((x) => x.name === 'Карта за уровень');
  function cardChoice(
    items: Card[],
    value: string,
    change: (id: string) => void,
  ) {
    return (
      <select
        aria-label="Выбор карты"
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">Выберите карту</option>
        {items.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title} · {c.info}
          </option>
        ))}
      </select>
    );
  }
  return (
    <>
      <strong>
        Уровень {level} · Ранг {rank} · Очки {left} / {level === 1 ? 0 : 2}
      </strong>
      {last && <Changes id={'advance/' + (log.length - 1)} />}
      {level === 1 ? (
        <small>
          На новом уровне вы получите два выбора, карту домена и при смене ранга
          — опыт +2 и Мастерство +1.
        </small>
      ) : (
        <>
          <small>
            Кость комбо d{4 + combo * 2} · Отмечено в ранге:{' '}
            {used.join(', ') || '—'}
          </small>
          {multi && <small>Мультикласс · {multi.choices.join(' · ')}</small>}
          {freeDue && (
            <button
              onClick={() => {
                reset();
                pick(11);
              }}
            >
              Карта за уровень · бесплатно
            </button>
          )}
          {left > 0 && (
            <select
              aria-label="Улучшение"
              value={index}
              onChange={(e) => {
                reset();
                pick(Number(e.target.value));
              }}
            >
              {boosts.map((name, i) => (
                <option
                  key={i}
                  value={i}
                  disabled={!options[i] || ([7, 8].includes(i) && left < 2)}
                >
                  {name} · {[7, 8].includes(i) ? 2 : 1}{' '}
                  {options[i] ? '· Ранг ' + options[i] : '· недоступно'}
                </option>
              ))}
              {freeDue && <option value={11}>Карта за уровень</option>}
            </select>
          )}
          {(left > 0 || free) && (
            <>
              {ranks[index]?.length > 1 && (
                <label>
                  Ячейка ранга
                  <Choice
                    label="Ячейка ранга"
                    empty=""
                    value={String(options[index])}
                    options={ranks[index].map(String)}
                    onChange={(s) => {
                      first('');
                      second('');
                      chooseRank(+s);
                    }}
                  />
                </label>
              )}
              {(free || index === 4) && (
                <Choice
                  label="Домен карты"
                  empty="Все домены"
                  options={domains}
                  value={domain}
                  onChange={(s) => {
                    filter(s);
                    first('');
                  }}
                />
              )}
              {pair && (
                <div className="row">
                  {[a, b].map((v, i) => (
                    <Choice
                      key={i}
                      label={'Выбор ' + (i + 1)}
                      options={list.filter((x) => x !== (i ? a : b))}
                      value={v}
                      onChange={i ? second : first}
                    />
                  ))}
                </div>
              )}
              {card &&
                cardChoice(available, a, (id) => {
                  first(id);
                  second('');
                  if (index === 8) filter('');
                })}
              {card && a && (
                <details className="reserve">
                  <summary>Описание карты</summary>
                  <article>{cards.find((c) => c.id === a)?.body}</article>
                </details>
              )}
              {index === 8 && secondClass && (
                <Choice
                  label="Домен мультикласса"
                  empty="Выберите домен"
                  options={secondClass.domain.split(' · ')}
                  value={domain}
                  onChange={filter}
                />
              )}
              {index === 8 &&
                a &&
                cardChoice(
                  cards.filter(
                    (c) =>
                      c.kind === 'subclass' &&
                      c.info.includes('Основа') &&
                      c.info.includes(
                        cards.find((x) => x.id === a)?.title ?? '',
                      ) &&
                      !hero.cards.includes(c.id),
                  ),
                  b,
                  second,
                )}
              {index === 10 && (
                <>
                  <input
                    placeholder="Название улучшения"
                    value={note}
                    onChange={(e) => write(e.target.value)}
                  />
                  <EffectInput add={(e) => set([...custom, e])} />
                  <small>
                    {custom.map((x) => x.target + ' ' + x.amount).join(', ')}
                  </small>
                </>
              )}
              <button
                className="gold"
                disabled={
                  (!free && (!options[index] || cost > left)) ||
                  (pair && (!a || !b || a === b)) ||
                  (card && !a) ||
                  (index === 8 && (!b || !domain)) ||
                  (index === 10 && !note.trim())
                }
                onClick={take}
              >
                {free ? 'Получить карту' : 'Применить · ' + cost}
              </button>
            </>
          )}
        </>
      )}
      {level < 10 && (
        <button
          onClick={() => {
            if (
              (!left && !freeDue) ||
              confirm('Перейти дальше без оставшихся выборов этого уровня?')
            )
              next();
          }}
        >
          Повысить до {level + 1}
        </button>
      )}
      {last && (
        <>
          <button
            onClick={() => {
              if (!confirm('Отменить «' + last.name + '»?')) return;
              const ids = last.ids ?? [];
              update({
                startLevel: log.length === 1 ? undefined : hero.startLevel,
                advances: log.slice(0, -1),
                values: {
                  ...hero.values,
                  Уровень: String(
                    last.name === 'Новый уровень' ? last.level - 1 : level,
                  ),
                },
                cards: hero.cards.filter((x) => !ids.includes(x)),
                vault: hero.vault.filter((x) => !ids.includes(x)),
              });
              reset();
              pick(0);
            }}
          >
            Отменить · {last.name}
          </button>
          <details className="reserve">
            <summary>История · {log.length}</summary>
            {[...log].reverse().map((x, i) => (
              <p key={i}>
                {x.level} · {x.name} {x.choices.join(', ')}{' '}
                {x.effects.map((e) => e.target + ' ' + e.amount).join(', ')}
              </p>
            ))}
          </details>
        </>
      )}
    </>
  );
}
