import { actionCost } from './action-cost';
import { Progress } from './Progress';
import { Creation } from './Creation';
import { Actions } from './Effects';
import { resetCounters } from './rest';
import {
  calculate,
  sources,
  migrate,
  rankOf,
  comboDie,
  isFighter,
} from './rules';
import { Totals, StatField } from './Totals';
import { useEffect, useState, useRef } from 'react';
import {
  Heart,
  Zap,
  TrendingUp,
  Flame,
  Sparkles,
  Shield,
  Minus,
  Plus,
  House,
  ChevronDown,
  BookOpen,
  Layers,
  Swords,
  Backpack,
  NotebookPen,
  Dices,
  X,
  UserRound,
} from 'lucide-react';
import {
  traits,
  resources,
  combat,
  heroes,
  restore,
  save,
  fresh,
  type Hero,
  type Editor,
} from './model';
import { Cards } from './Cards';
import { useCatalog, resolveCards } from './catalog';
import { Transfer } from './Transfer';
import { Equipment } from './Equipment';
import { useEquipment, inventory, armorValues } from './gear';
import { Choice, levels } from './Choice';
import { kinds } from './model';
import type { Card } from './catalog';

const sections = {
  Персонаж: [
    'Уровень',
    'Местоимения',
    'Класс',
    'Подкласс',
    'Родословная',
    'Сообщество',
    'Предыстория',
    'Связи',
  ],
  Параметры: [...combat, ...resources.map((k) => k + ' макс.'), ...traits],
  Инвентарь: ['Горсти', 'Мешки', 'Сундуки', 'Предметы', 'Расходники'],
  Опыт: [
    'Опыт 1',
    'Бонус 1',
    'Опыт 2',
    'Бонус 2',
    'Опыт 3',
    'Бонус 3',
    'Опыт 4',
    'Бонус 4',
    'Опыт 5',
    'Бонус 5',
    'Другой опыт',
    'Способности',
  ],
  Заметки: ['Состояния', 'Шрамы', 'Дневник'],
};
const numeric = [
  ...sections.Параметры,
  'Уровень',
  'Бонус 1',
  'Бонус 2',
  'Бонус 3',
  'Бонус 4',
  'Бонус 5',
  'Горсти',
  'Мешки',
  'Сундуки',
];
function Fields({
  hero,
  update,
  section,
  cards,
  derived,
}: Editor & {
  section: keyof typeof sections;
  cards: Card[];
  derived: Record<string, string>;
}) {
  return (
    <div className="fields">
      {section === 'Персонаж' && (
        <label>
          Имя
          <input
            value={hero.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
      )}
      {sections[section].map((k) => {
        const kind = Object.entries(kinds).find(([, name]) => name === k)?.[0];
        const choices =
          k === 'Уровень'
            ? levels
            : kind
              ? cards
                  .filter((c) => c.kind === kind)
                  .map((c) => c.title)
                  .sort((a, b) => a.localeCompare(b, 'ru'))
              : undefined;
        if (k === 'Уровень' && hero.advances?.length)
          return (
            <label key={k}>
              Уровень
              <input readOnly value={hero.values[k]} />
              <small>Через прокачку</small>
            </label>
          );
        if (choices)
          return (
            <label key={k}>
              {k}
              <Choice
                label={k}
                options={choices}
                value={hero.values[k] ?? ''}
                empty={k === 'Уровень' ? '' : '—'}
                onChange={(s) => update({ values: { ...hero.values, [k]: s } })}
              />
            </label>
          );
        if (section === 'Параметры' || k.startsWith('Бонус '))
          return (
            <StatField
              key={k}
              name={k}
              base={hero.values[k] ?? ''}
              armor={derived[k]}
              onChange={(value) =>
                update({ values: { ...hero.values, [k]: value } })
              }
            />
          );
        const long = [
          'Состояния',
          'Шрамы',
          'Дневник',
          'Предметы',
          'Расходники',
          'Предыстория',
          'Связи',
          'Свойства',
          'Другой опыт',
          'Способности',
        ].includes(k);
        const props = {
          value: hero.values[k] ?? '',
          onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => update({ values: { ...hero.values, [k]: e.target.value } }),
        };
        return (
          <label key={k} className={long ? 'wide' : ''}>
            {k}
            {long ? (
              <textarea rows={4} {...props} />
            ) : (
              <input
                type={numeric.includes(k) ? 'number' : 'text'}
                {...props}
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
const icons = [Heart, Flame, Sparkles, Shield];
function Meters({ hero, update, values }: Editor & { values: Hero['values'] }) {
  return (
    <div className="meters">
      {resources.map((k, i) => {
        const Icon = icons[i];
        const max = Math.max(0, Number(values[k + ' макс.']) || 0);
        const n = Math.min(max, Number(hero.values[k]) || 0);
        function change(step: number) {
          update({ values: { ...hero.values, [k]: String(n + step) } });
        }
        return (
          <div className="meter" key={k}>
            <strong>
              <Icon />
              {k}
            </strong>
            <div>
              <button
                aria-label={k + ' −'}
                disabled={!n}
                onClick={() => change(-1)}
              >
                <Minus />
              </button>
              <b>
                {n}
                <small>/{max}</small>
              </b>
              <button
                aria-label={k + ' +'}
                disabled={n >= max}
                onClick={() => change(1)}
              >
                <Plus />
              </button>
            </div>
            <div className="track">
              <div style={{ width: (max ? (n / max) * 100 : 0) + '%' }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
function Roller({
  hero,
  start,
  attack,
}: {
  hero: Hero;
  start: string;
  attack: boolean;
}) {
  const [trait, pick] = useState(start);
  const [bonus, adjust] = useState(attack ? hero.values.Атака || '0' : '');
  const [result, set] = useState('');
  return (
    <>
      <div className="row">
        <select value={trait} onChange={(e) => pick(e.target.value)}>
          {traits.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Бонус"
          value={bonus}
          onChange={(e) => adjust(e.target.value)}
        />
      </div>
      <button
        className="gold"
        onClick={() => {
          const die = () => 1 + Math.floor(Math.random() * 12);
          const a = die(),
            b = die(),
            mod = Number(hero.values[trait] || 0) + Number(bonus);
          set(
            trait +
              ' · ' +
              (a + b + mod) +
              ' · ' +
              (a === b
                ? 'Критический успех'
                : a > b
                  ? 'С надеждой'
                  : 'Со страхом') +
              '\nНадежда ' +
              a +
              '  /  Страх ' +
              b +
              '  /  Бонус ' +
              mod,
          );
        }}
      >
        <Dices />
        Бросить 2d12
      </button>
      <article>{result}</article>
    </>
  );
}
function Roster({
  choose,
  current,
  create,
}: {
  choose: (h: Hero) => void;
  current: string;
  create: () => void;
}) {
  const [all, set] = useState<Hero[]>([]);
  useEffect(() => {
    void heroes.toArray().then(set);
  }, []);
  return (
    <>
      <button className="gold" onClick={create}>
        <Plus />
        Новый персонаж
      </button>
      {all.map((h) => (
        <button
          key={h.id}
          disabled={h.id === current}
          onClick={() => choose(h)}
        >
          {h.name || 'Без имени'} · Ур. {h.values.Уровень}
        </button>
      ))}
    </>
  );
}
const tabs = {
  Действия: Zap,
  Прокачка: TrendingUp,
  Карты: Layers,
  Снаряжение: Swords,
  Инвентарь: Backpack,
  Опыт: BookOpen,
  Заметки: NotebookPen,
  Бросок: Dices,
};
type Panel =
  | keyof typeof tabs
  | keyof typeof sections
  | 'Персонажи'
  | 'Новый персонаж'
  | 'Создание персонажа';
export default function Sheet() {
  const catalog = useCatalog();
  const [version, reload] = useState(0);
  const equipment = useEquipment(version);
  const [hero, set] = useState<Hero>();
  const [error, fail] = useState('');
  const [panel, open] = useState<Panel>();
  const [trait, pick] = useState(traits[0]);
  const [attack, aim] = useState(false);
  const [selectedAttackBonus, setAttackBonus] = useState(0);
  const revision = useRef(0);
  useEffect(() => {
    void restore()
      .then(migrate)
      .then(set)
      .catch(() => fail('Нет доступа к IndexedDB'));
  }, []);
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape') open(undefined);
    }
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  if (!hero)
    return (
      <div className="dh">
        {error || 'Открываем лист…'} <a href="#">В меню</a>
      </div>
    );
  function commit(next: Hero) {
    set(next);
    const seq = ++revision.current;
    void save(next)
      .then(() => {
        if (seq === revision.current) fail('');
      })
      .catch(() => fail('Не удалось сохранить на устройстве'));
  }
  const editor = {
    hero,
    update: (patch: Partial<Hero>) => commit({ ...hero, ...patch }),
  };
  const gear = inventory(hero, equipment.items);
  const derived = armorValues(hero.values, gear);

  const cards = resolveCards(hero, catalog.cards);
  const active = sources(hero, cards, gear);
  const result = calculate({ ...hero.values, ...derived }, active);
  const v = result.values;
  const role =
    v.Класс ||
    cards.find(
      (c) =>
        c.kind === 'class' &&
        hero.cards.includes(c.id) &&
        !hero.vault.includes(c.id),
    )?.title;
  return (
    <main className="dh">
      <div className="sheet">
        <div className="row top">
          <a href="#" aria-label="Главное меню">
            <House />
          </a>
          <button className="identity" onClick={() => open('Персонаж')}>
            <span>
              {hero.name || 'Имя персонажа'}
              <small>
                <span>{role || 'Daggerheart'}</span> · Ур. {v.Уровень} · Ранг{' '}
                {rankOf(Number(v.Уровень))}
              </small>
            </span>
            <UserRound />
          </button>
          <button aria-label="Персонажи" onClick={() => open('Персонажи')}>
            <ChevronDown />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <Meters {...editor} values={v} />
        {panel ? (
          <section className="drawer" key={panel}>
            <div className="row">
              <h2>{panel}</h2>
              <button aria-label="Закрыть" onClick={() => open(undefined)}>
                <X />
              </button>
            </div>
            <div className="content">
              <Totals.Provider value={result}>
                {panel === 'Новый персонаж' ? (
                  <>
                    <button
                      className="gold"
                      onClick={() => open('Создание персонажа')}
                    >
                      Создать пошагово
                    </button>
                    <button
                      onClick={() => {
                        commit(fresh());
                        open('Персонаж');
                      }}
                    >
                      Заполнить самостоятельно
                    </button>
                  </>
                ) : panel === 'Создание персонажа' ? (
                  <Creation
                    cards={cards}
                    items={equipment.items}
                    finish={(h) => {
                      commit(h);
                      open(undefined);
                    }}
                    cancel={() => open('Новый персонаж')}
                  />
                ) : panel === 'Прокачка' ? (
                  <Progress {...editor} cards={cards} />
                ) : panel === 'Действия' ? (
                  <Actions
                    active={active}
                    result={result}
                    combo={isFighter(hero, cards) ? comboDie(hero.advances) : 0}
                    dimLight={!!hero.dimLight}
                    modes={hero.modes ?? {}}
                    endMode={(id) => {
                      const modes = { ...hero.modes };
                      if (id) delete modes[id];
                      editor.update({ modes: id ? modes : {} });
                    }}
                    spend={(resource, amount = 1, tracked, action, source) => {
                      const next = actionCost(hero.values, v, resource, amount);
                      if (
                        tracked?.counter &&
                        tracked.counter.value >= tracked.counter.max
                      )
                        return;
                      if (next !== undefined) {
                        const values = {
                          ...hero.values,
                          [resource]: String(next),
                        };
                        if (action?.recover) {
                          const {
                            resource: target,
                            amount,
                            die,
                          } = action.recover;
                          const delta = die
                            ? 1 + Math.floor(Math.random() * amount)
                            : amount;
                          const current = Number(values[target] || 0);
                          values[target] = String(
                            ['Здоровье', 'Надежда'].includes(target)
                              ? Math.min(
                                  Number(v[target + ' макс.'] || 0),
                                  current + delta,
                                )
                              : Math.max(0, current - delta),
                          );
                        }
                        editor.update({
                          ...(action?.mode && source
                            ? {
                                modes: {
                                  ...hero.modes,
                                  [source.id]: action.mode,
                                },
                              }
                            : {}),
                          ...(tracked?.counter
                            ? {
                                rules: {
                                  ...hero.rules,
                                  [tracked.id]: {
                                    tags: tracked.tags,
                                    effects:
                                      hero.rules?.[tracked.id]?.effects ??
                                      tracked.effects,
                                    actions: tracked.actions,
                                    linkedItems: tracked.linkedItems,
                                    counter: {
                                      ...tracked.counter,
                                      value: tracked.counter.value + 1,
                                    },
                                  },
                                },
                              }
                            : {}),
                          values,
                        });
                      }
                    }}
                    toggleLight={() =>
                      editor.update({ dimLight: !hero.dimLight })
                    }
                    rest={(event) =>
                      editor.update({
                        rules: resetCounters(hero.rules ?? {}, event),
                        modes: {},
                        values:
                          event !== 'session' &&
                          active.some(
                            (s) =>
                              s.id === 'community/frostborne' ||
                              s.id === 'gear/blessed-anlace',
                          )
                            ? {
                                ...hero.values,
                                Здоровье: String(
                                  Math.min(
                                    Number(v['Здоровье макс.'] || 0),
                                    Number(hero.values.Здоровье || 0) +
                                      Number(
                                        active.some(
                                          (s) =>
                                            s.id === 'community/frostborne',
                                        ),
                                      ) +
                                      Number(
                                        active.some(
                                          (s) => s.id === 'gear/blessed-anlace',
                                        ),
                                      ),
                                  ),
                                ),
                              }
                            : hero.values,
                      })
                    }
                    count={(s, value) => {
                      if (s.counter)
                        editor.update({
                          rules: {
                            ...hero.rules,
                            [s.id]: {
                              tags: s.tags,
                              effects: hero.rules?.[s.id]?.effects ?? s.effects,
                              counter: { ...s.counter, value },
                              actions: s.actions,
                              linkedItems: s.linkedItems,
                            },
                          },
                        });
                    }}
                    roll={(t, bonus) => {
                      setAttackBonus(bonus);
                      aim(true);
                      pick(t);
                      open('Бросок');
                    }}
                  />
                ) : panel === 'Карты' ? (
                  <Cards {...editor} {...catalog} cards={cards} />
                ) : panel === 'Персонажи' ? (
                  <>
                    <Transfer
                      hero={{ ...hero, gear }}
                      cards={cards}
                      choose={(h) => {
                        commit(migrate(h));
                        open('Персонаж');
                      }}
                    />
                    <Roster
                      create={() => open('Новый персонаж')}
                      current={hero.id}
                      choose={(h) => {
                        commit(migrate(h));
                        open('Персонаж');
                      }}
                    />
                  </>
                ) : panel === 'Снаряжение' ? (
                  <Equipment
                    {...editor}
                    gear={gear}
                    {...equipment}
                    refresh={() => reload((n) => n + 1)}
                  />
                ) : panel === 'Бросок' ? (
                  <Roller
                    attack={attack}
                    hero={{
                      ...hero,
                      values: { ...v, Атака: String(selectedAttackBonus) },
                    }}
                    start={trait}
                  />
                ) : (
                  <Fields
                    {...editor}
                    cards={cards}
                    derived={derived}
                    section={panel}
                  />
                )}
              </Totals.Provider>
            </div>
          </section>
        ) : (
          <section className="overview">
            <button className="stats" onClick={() => open('Параметры')}>
              {combat.map((k) => (
                <span key={k}>
                  <b>{v[k]}</b>
                  {k}
                </span>
              ))}
            </button>
            <div className="row">
              <h2>Характеристики</h2>
              <button onClick={() => open('Параметры')}>Изменить</button>
            </div>
            <div className="traits">
              {traits.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    aim(false);
                    pick(t);
                    open('Бросок');
                  }}
                >
                  <b>
                    {Number(v[t]) > 0 ? '+' : ''}
                    {v[t] || 0}
                  </b>
                  {t}
                </button>
              ))}
            </div>
            <nav>
              {Object.entries(tabs).map(([name, Icon]) => (
                <button
                  key={name}
                  onClick={() => {
                    aim(false);
                    pick(traits[0]);
                    open(name as Panel);
                  }}
                >
                  <Icon />
                  {name}
                </button>
              ))}
            </nav>
          </section>
        )}
      </div>
    </main>
  );
}
