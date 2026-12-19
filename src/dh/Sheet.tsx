import { actionCost, recoverResource } from './action-cost';
import { Progress } from './Progress';
import { Creation } from './Creation';
import { expire, running } from './abilities';
import { Paper } from './Paper';
import { Actions } from './Effects';
import { resetCounters } from './rest';
import {
  calculate,
  sources,
  migrate,
  rankOf,
  comboDie,
  isFighter,
  fighterStrike,
  counterRule,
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
        if (k === 'Уровень' && (hero.advances?.length || hero.startLevel))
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
                disabled={
                  n >= max ||
                  (k === 'Броня' && Number(values['Блокировка брони'] || 0) > 0)
                }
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
  advantage,
  custom,
  repeatableAdvantage,
  prepareRoll,
}: {
  hero: Hero;
  start: string;
  attack: boolean;
  advantage: boolean;
  custom: string[];
  repeatableAdvantage: boolean;
  prepareRoll: (useAdvantage: boolean) => void;
}) {
  const [trait, pick] = useState(start);
  const [manual, adjust] = useState<string>();
  const bonus = manual ?? (attack ? hero.values.Атака || '0' : '');
  const [result, set] = useState('');
  const [usedAdvantage, setUsedAdvantage] = useState(false);
  const edge =
    Number(
      repeatableAdvantage ||
        (advantage && !usedAdvantage) ||
        custom.includes('Преимущество'),
    ) - Number(custom.includes('Помеха'));
  const [spell, setSpell] = useState(false);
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
      <small>
        2d12 {edge > 0 ? '+ d6' : edge < 0 ? '− d6' : ''} · {trait}{' '}
        {hero.values[trait] || 0} · Бонус {bonus || 0}{' '}
        {spell
          ? ' · Заклинание ' + (hero.values['Бросок заклинания'] || 0)
          : ''}{' '}
        {Number(hero.values['Кость гибридной формы'])
          ? ' + d' + hero.values['Кость гибридной формы']
          : ''}
      </small>
      <button
        onClick={() => {
          const used = advantage && !usedAdvantage;
          prepareRoll(used);
          if (used) setUsedAdvantage(true);
          set('Бросок выполнен вручную');
        }}
      >
        Бросил вручную
      </button>
      {!attack && (
        <button aria-pressed={spell} onClick={() => setSpell(!spell)}>
          Бросок заклинания
        </button>
      )}
      <button
        className="gold"
        onClick={() => {
          const die = () => 1 + Math.floor(Math.random() * 12);
          const preparedAdvantage = advantage && !usedAdvantage;
          const advantageDie = edge * (1 + Math.floor(Math.random() * 6));
          if (preparedAdvantage) setUsedAdvantage(true);
          prepareRoll(preparedAdvantage);
          const a = die(),
            b = die(),
            hybrid = Number(hero.values['Кость гибридной формы'] || 0),
            extra = hybrid ? 1 + Math.floor(Math.random() * hybrid) : 0,
            mod =
              Number(hero.values[trait] || 0) +
              Number(bonus) +
              extra +
              advantageDie +
              (!attack && spell
                ? Number(hero.values['Бросок заклинания'] || 0)
                : 0);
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
              mod +
              (advantageDie
                ? (edge > 0 ? ' · Преимущество +' : ' · Помеха ') + advantageDie
                : '') +
              (hybrid ? ' · Гибридная форма ' + extra + '/' + hybrid : ''),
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
  | 'Перенос с бумаги'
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
  const [selectedWeapon, selectWeapon] = useState('');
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
    if (next.id !== hero?.id) selectWeapon('');
    if (
      Object.values(next.rules ?? {}).some((r) =>
        r.abilities?.some((a) => a.active),
      )
    ) {
      next = {
        ...next,
        rules: expire(
          next.rules,
          'inactive',
          sources(
            next,
            resolveCards(next, catalog.cards),
            inventory(next, equipment.items),
          ),
        ),
      };
    }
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
              {panel === 'Бросок' && attack && (
                <button onClick={() => open('Действия')}>К урону</button>
              )}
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
                    <button onClick={() => open('Перенос с бумаги')}>
                      Перенести с бумаги · любой уровень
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
                ) : panel === 'Перенос с бумаги' ? (
                  <Paper
                    cards={cards}
                    items={equipment.items}
                    finish={(h) => {
                      commit(h);
                      open(undefined);
                    }}
                  />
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
                    selected={selectedWeapon}
                    select={selectWeapon}
                    gear={gear}
                    editor={editor}
                    active={active}
                    result={result}
                    combo={
                      isFighter(hero, cards)
                        ? comboDie(
                            hero.advances,
                            Number(hero.values['Кость комбо на старте'] || 0),
                          )
                        : 0
                    }
                    dimLight={!!hero.dimLight}
                    modes={hero.modes ?? {}}
                    endMode={(id, ids, event) => {
                      const modes = { ...hero.modes };
                      for (const key of ids ?? (id ? [id] : Object.keys(modes)))
                        delete modes[key];
                      editor.update({
                        modes,
                        rules: event ? expire(hero.rules, event) : hero.rules,
                      });
                    }}
                    spend={(resource, amount = 1, tracked, action, source) => {
                      if (action?.amountLabel && amount < 1) return;
                      const next = actionCost(hero.values, v, resource, amount);
                      if (
                        tracked?.counter &&
                        tracked.counter.value >= tracked.counter.max
                      )
                        return;
                      if (next !== undefined) {
                        const trackedRule = tracked?.counter
                          ? counterRule(tracked, tracked.counter.value + 1)
                          : undefined;
                        const paid = {
                          ...hero.values,
                          [resource]: String(next),
                        };
                        const values = action?.recover
                          ? recoverResource(
                              paid,
                              v,
                              {
                                ...action.recover,
                                amount: action.recover.perCost
                                  ? amount * action.recover.amount
                                  : action.recover.amount,
                              },
                              (sides) => 1 + Math.floor(Math.random() * sides),
                            )
                          : paid;
                        editor.update({
                          ...(action?.store && source
                            ? {
                                vault: [...new Set([...hero.vault, source.id])],
                              }
                            : {}),
                          ...(action?.mode && source
                            ? {
                                modes: {
                                  ...hero.modes,
                                  [source.id]:
                                    action.mode === 'rage' &&
                                    hero.modes?.[source.id] === 'rage'
                                      ? 'rage2'
                                      : action.mode,
                                },
                              }
                            : {}),
                          ...(tracked && trackedRule
                            ? {
                                rules: {
                                  ...hero.rules,
                                  [tracked.id]: trackedRule,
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
                        rules: expire(
                          resetCounters(hero.rules ?? {}, event),
                          event,
                        ),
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
                      const rule = counterRule(s, value);
                      if (rule)
                        editor.update({
                          rules: {
                            ...hero.rules,
                            [s.id]: rule,
                          },
                        });
                    }}
                    roll={(t, bonus) => {
                      setAttackBonus(bonus - Number(v.Атака || 0));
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
                    classWeapon={fighterStrike(hero, cards, gear)}
                    {...equipment}
                    refresh={() => reload((n) => n + 1)}
                  />
                ) : panel === 'Бросок' ? (
                  <Roller
                    custom={running(active)
                      .filter((a) => attack || a.duration !== 'До конца атаки')
                      .flatMap((a) => a.parts.map((p) => p.kind))}
                    repeatableAdvantage={
                      attack &&
                      !!hero.dimLight &&
                      active.some(
                        (source) => source.id === 'domain-card/shadowhunter',
                      )
                    }
                    advantage={active.some(
                      (s) =>
                        (s.id === 'domain-card/inevitable' &&
                          hero.modes?.[s.id] === 'inevitable') ||
                        (s.id === 'domain-card/reckless' &&
                          attack &&
                          hero.modes?.[s.id] === 'reckless'),
                    )}
                    prepareRoll={(useAdvantage) => {
                      const forceId = 'domain-card/force-of-nature';
                      const force =
                        hero.modes?.[forceId] === 'force' &&
                        active.some((source) => source.id === forceId);
                      if (
                        !force &&
                        !useAdvantage &&
                        !running(active).some((a) => a.duration === 'До броска')
                      )
                        return;

                      const modes = { ...hero.modes };
                      if (useAdvantage) {
                        if (attack) delete modes['domain-card/reckless'];
                        delete modes['domain-card/inevitable'];
                      }
                      const hope = force
                        ? actionCost(hero.values, v, 'Надежда', 1)
                        : undefined;
                      if (force && hope === undefined) delete modes[forceId];
                      editor.update({
                        modes,
                        rules: expire(hero.rules, 'До броска'),
                        ...(hope !== undefined
                          ? {
                              values: { ...hero.values, Надежда: String(hope) },
                            }
                          : {}),
                      });
                    }}
                    attack={attack}
                    hero={{
                      ...hero,
                      values: {
                        ...v,
                        Атака: String(
                          selectedAttackBonus + Number(v.Атака || 0),
                        ),
                      },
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
