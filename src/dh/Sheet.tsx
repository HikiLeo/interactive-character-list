import { useEffect, useState, useRef } from 'react';
import {
  Heart,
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
        if (k in derived)
          return (
            <label key={k}>
              {k}
              <input readOnly value={derived[k]} />
              <small>Из доспехов</small>
            </label>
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
function Roller({ hero, start }: { hero: Hero; start: string }) {
  const [trait, pick] = useState(start);
  const [bonus, adjust] = useState('');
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
}: {
  choose: (h: Hero) => void;
  current: string;
}) {
  const [all, set] = useState<Hero[]>([]);
  useEffect(() => {
    void heroes.toArray().then(set);
  }, []);
  return (
    <>
      <button className="gold" onClick={() => choose(fresh())}>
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
  Карты: Layers,
  Снаряжение: Swords,
  Инвентарь: Backpack,
  Опыт: BookOpen,
  Заметки: NotebookPen,
  Бросок: Dices,
};
type Panel = keyof typeof tabs | keyof typeof sections | 'Персонажи';
export default function Sheet() {
  const catalog = useCatalog();
  const [version, reload] = useState(0);
  const equipment = useEquipment(version);
  const [hero, set] = useState<Hero>();
  const [error, fail] = useState('');
  const [panel, open] = useState<Panel>();
  const [trait, pick] = useState(traits[0]);
  const revision = useRef(0);
  useEffect(() => {
    void restore()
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
  const v = { ...hero.values, ...derived };
  const cards = resolveCards(hero, catalog.cards);
  const role =
    v.Класс ||
    cards.find((c) => c.kind === 'class' && hero.cards.includes(c.id))?.title;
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
                {role || 'Daggerheart'} · Ур. {v.Уровень}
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
              {panel === 'Карты' ? (
                <Cards {...editor} {...catalog} cards={cards} />
              ) : panel === 'Персонажи' ? (
                <>
                  <Transfer
                    hero={{ ...hero, gear }}
                    cards={cards}
                    choose={(h) => {
                      commit(h);
                      open('Персонаж');
                    }}
                  />
                  <Roster
                    current={hero.id}
                    choose={(h) => {
                      commit(h);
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
                <Roller hero={hero} start={trait} />
              ) : (
                <Fields
                  {...editor}
                  cards={cards}
                  derived={derived}
                  section={panel}
                />
              )}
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
