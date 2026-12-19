import { comboStatus } from './combo';
import { domainHand, placeCards } from './hand';
import { CardPicker } from './CardPicker';
import { useState } from 'react';
import { traits, type Editor } from './model';
import { Choice } from './Choice';
import { EffectInput } from './Effects';
import { plus, rankOf, isFighter, type Advance } from './rules';
import { Changes } from './Totals';
import { remaining, undoPlan } from './history';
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
  const actual = Number(hero.values.Уровень || 1);
  const [level, chooseLevel] = useState(actual);
  const rank = rankOf(level);
  const log = hero.advances ?? [];
  const current = log.filter((a) => a.level === level);
  const left = remaining(hero, level);
  const selectable = Array.from(
    new Set([actual, ...log.map((a) => a.level), hero.startLevel ?? actual]),
  )
    .filter((n) => n >= 2)
    .sort((x, y) => y - x);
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
  const fighter = isFighter(hero, cards);
  const combo = comboStatus(hero, level);
  const ranks = boosts.map((name, i) => {
    if (i === 9 && (!fighter || combo.used || combo.die === combo.next))
      return [];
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
  const primary =
    cards.find((c) => c.kind === 'class' && c.title === hero.values.Класс) ??
    cards.find(
      (c) =>
        c.kind === 'class' &&
        hero.cards.includes(c.id) &&
        !multi?.ids?.includes(c.id),
    );
  const access = [
    ...(primary?.domain.split(' · ') ?? []),
    ...(multi && multi.level <= level ? [multi.choices.at(-1) ?? ''] : []),
  ];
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
          (!access.length || access.includes(c.domain)) &&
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
      startLevel: hero.startLevel ?? actual,
      values: {
        ...hero.values,
        Уровень: String(Math.max(actual, entry.level)),
      },
      advances: [...log, { ...entry, ids }],
      ...placeCards(hero, cards, ids),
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
    chooseLevel(n);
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
  function selectLevel(n: number) {
    chooseLevel(n);
    reset();
    pick(0);
  }
  function undo(i: number) {
    const plan = undoPlan(hero, i);
    if (!confirm(plan.message)) return;
    update(plan.patch);
    selectLevel(plan.level);
  }
  const freeDue =
    current.some((x) => x.name === 'Новый уровень') &&
    !current.some((x) => x.name === 'Карта за уровень');
  return (
    <>
      <small>
        Домен в руке · {domainHand(hero, cards).length}/5{' '}
        {domainHand(hero, cards).length >= 5
          ? ' · Новые карты идут в запас'
          : ''}
      </small>
      {last?.ids?.some((id) => hero.vault.includes(id)) && (
        <strong role="status">
          Карта в запасе · сменить руку можно в «Картах»
        </strong>
      )}
      {selectable.length > 1 && (
        <select
          aria-label="Уровень для распределения"
          value={level}
          onChange={(e) => selectLevel(Number(e.target.value))}
        >
          {selectable.map((n) => (
            <option key={n} value={n}>
              {n === actual ? 'Текущий уровень ' : 'Уровень '}
              {n} · осталось {remaining(hero, n)} из 2
            </option>
          ))}
        </select>
      )}
      <strong>
        Уровень {level} · Ранг {rank} · Очки {left} /{' '}
        {level <= (hero.startLevel ?? 1) ? 0 : 2}
      </strong>
      {fighter && (
        <div className="comboUpgrade">
          <strong>
            Комбо-удары · d{combo.die}
            {combo.next !== combo.die ? ' → d' + combo.next : ''}
          </strong>
          <small>{combo.hint}</small>
          {combo.available && (
            <button
              className="gold"
              onClick={() => {
                if (
                  confirm(
                    'Повысить кость комбо до d' +
                      combo.next +
                      ' за 1 очко уровня ' +
                      level +
                      '?',
                  )
                )
                  record({
                    name: boosts[9],
                    level,
                    rank,
                    choices: [],
                    cost: 1,
                    effects: [],
                  });
              }}
            >
              Повысить до d{combo.next} · 1 очко
            </button>
          )}
        </div>
      )}
      {last?.level === level && <Changes id={'advance/' + (log.length - 1)} />}
      {level === 1 || level === (hero.startLevel ?? 1) ? (
        <small>
          На новом уровне вы получите два выбора, карту домена и при смене ранга
          — опыт +2 и Мастерство +1.
        </small>
      ) : (
        <>
          <small>Отмечено в ранге: {used.join(', ') || '—'}</small>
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
              {card && (
                <CardPicker
                  key={index}
                  label={index === 8 ? 'Класс мультикласса' : 'Выбор карты'}
                  cards={available}
                  value={a}
                  onSelect={(id) => {
                    first(id);
                    second('');
                    if (index === 8) filter('');
                  }}
                />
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
              {index === 8 && secondClass && (
                <CardPicker
                  key={secondClass.id}
                  label="Основа подкласса"
                  cards={cards.filter(
                    (c) =>
                      c.kind === 'subclass' &&
                      c.info.split(' · ')[0] === 'Основа' &&
                      c.info.split(' · ')[1] === secondClass.title &&
                      !hero.cards.includes(c.id),
                  )}
                  value={b}
                  onSelect={second}
                />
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
      {level !== actual && (
        <button onClick={() => selectLevel(actual)}>
          К текущему уровню · {actual}
        </button>
      )}
      {level === actual && level < 10 && (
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
          <button onClick={() => undo(log.length - 1)}>
            Отменить · {last.name}
          </button>
          <details className="reserve">
            <summary>История · {log.length}</summary>
            {log
              .map((x, i) => (
                <div className="history-entry" key={i}>
                  <div>
                    <strong>
                      Ур. {x.level} · {x.name}
                    </strong>
                    {x.choices.length > 0 && (
                      <small>{x.choices.join(' · ')}</small>
                    )}
                    {x.effects.length > 0 && (
                      <small>
                        {x.effects
                          .map(
                            (e) =>
                              e.target +
                              ' ' +
                              (e.amount > 0 ? '+' : '') +
                              e.amount +
                              (e.scale ? ' × ' + e.scale : ''),
                          )
                          .join(' · ')}
                      </small>
                    )}
                    {x.name === 'Новый уровень' && (
                      <small>Откат до ур. {x.level - 1}</small>
                    )}
                  </div>
                  <button
                    aria-label={'Отменить ' + x.name + ' · ур. ' + x.level}
                    onClick={() => undo(i)}
                  >
                    ×
                  </button>
                </div>
              ))
              .reverse()}
          </details>
        </>
      )}
    </>
  );
}
