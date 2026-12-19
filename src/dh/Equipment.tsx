import { Effects } from './Effects';
import { useState } from 'react';
import { blank, equip, slots, type Item, type Slot } from './gear';
import { GearForm, ranks } from './GearForm';
import { Choice } from './Choice';
import { traits, type Editor } from './model';
function summary(x: Item) {
  return x.slot === 'armor'
    ? 'Пороги ' + x.major + ' / ' + x.severe + ' · Броня ' + x.score
    : [x.damage, x.type, x.trait, x.range, x.grip].filter(Boolean).join(' · ');
}
function Details({
  x,
  level,
  classWeapon = false,
}: {
  x: Item;
  level: number;
  classWeapon?: boolean;
}) {
  return (
    <article className="gear-detail">
      <CatalogImage src={x.image} />
      {classWeapon ? (
        <small>Оружие класса · {x.active ? 'Экипировано' : 'Не экипировано'}</small>
      ) : (
        <small>
          {x.custom ? 'Свой предмет' : 'ru.daggerheart.su'}{' '}
          {x.tier && '· Ранг ' + x.tier}
        </small>
      )}
      <h2>{x.title}</h2>
      {x.slot === 'armor' ? (
        <>
          <p>
            Броня +{x.score} · Базовые пороги {x.major} / {x.severe}
          </p>
          <strong>
            С уровнем {level} · Значительный {Number(x.major) + level} · Тяжёлый{' '}
            {Number(x.severe) + level}
          </strong>
        </>
      ) : (
        <>
          <strong>
            {x.damage} · {x.type}
          </strong>
          <p>{[x.trait, x.range, x.grip].filter(Boolean).join(' · ')}</p>
        </>
      )}
      {x.feature && <p>{x.feature}</p>}
    </article>
  );
}
export function Equipment({
  hero,
  update,
  items,
  gear,
  classWeapon,
  status,
  refresh,
}: Editor & {
  items: Item[];
  gear: Item[];
  classWeapon?: Item;
  status: string;
  refresh: () => void;
}) {
  const [slot, pick] = useState<Slot>('main');
  const [catalog, browse] = useState(false);
  const [query, search] = useState('');
  const [tier, rank] = useState('');
  const [page, go] = useState(0);
  const [draft, edit] = useState<Item>();
  const [selected, select] = useState<string>();
  const owned = gear.filter((x) => x.slot === slot);
  const current = owned.find((x) => x.active);
  const strike = slot === 'main' ? classWeapon : undefined;
  const reserve = owned.filter((x) => !x.active);
  const focus =
    gear.find((x) => x.id === selected) ?? items.find((x) => x.id === selected);
  const level = Number(hero.values.Уровень || 0);
  const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е');
  const list = items.filter(
    (x) =>
      x.slot === slot &&
      (!tier || x.tier === tier) &&
      normalize([x.title, summary(x), x.feature].join(' ')).includes(
        normalize(query.trim()),
      ),
  );
  const two = gear.find(
    (x) => x.active && x.slot === 'main' && x.grip === 'Двуручное',
  );
  function home() {
    edit(undefined);
    select(undefined);
    browse(false);
    go(0);
  }
  function apply(item: Item, active: boolean) {
    update({ gear: equip(gear, item, active) });
    home();
  }
  function entry(x: Item) {
    return (
      <button
        className="entry gear-option card-choice"
        key={x.id}
        onClick={() => select(x.id)}
      >
        <span>
          <CatalogImage src={x.image} />
          {catalog && owned.some((y) => y.id === x.id) && '✓ '}
          {x.title}
          <small>
            {x.tier && 'Ранг ' + x.tier + ' · '}
            {summary(x)}
          </small>
          {x.feature && <span className="card-excerpt">{x.feature}</span>}
        </span>
        ›
      </button>
    );
  }
  if (draft)
    return (
      <GearForm
        initial={draft}
        cancel={() => edit(undefined)}
        save={(x) => apply(x, !!x.active || !owned.some((y) => y.id === x.id))}
      />
    );
  if (focus) {
    const exists = owned.some((x) => x.id === focus.id);
    return (
      <>
        <div className="row">
          <button onClick={() => select(undefined)}>‹ Назад</button>
          <button onClick={() => edit(focus)}>Редактировать</button>
        </div>
        <Effects
          key={focus.id}
          hero={hero}
          update={update}
          id={'gear/' + focus.id}
          item={focus}
        />
        <Details x={focus} level={level} />
        {slot === 'off' && two && <small>В запас уйдёт {two.title}.</small>}
        {focus.grip === 'Двуручное' && (
          <small>Занимает обе руки. Второе оружие уйдёт в запас.</small>
        )}
        <div className="row">
          <button className="gold" onClick={() => apply(focus, !focus.active)}>
            {focus.active ? 'Снять' : 'Экипировать'}
          </button>
          {!exists ? (
            <button onClick={() => apply(focus, false)}>В запас</button>
          ) : (
            <button
              onClick={() => {
                if (confirm('Удалить «' + focus.title + '» из снаряжения?')) {
                  update({ gear: gear.filter((x) => x.id !== focus.id) });
                  home();
                }
              }}
            >
              Удалить
            </button>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <div className="row">
        {(Object.keys(slots) as Slot[]).map((s) => (
          <button
            key={s}
            aria-pressed={slot === s}
            onClick={() => {
              pick(s);
              search('');
              rank('');
              home();
            }}
          >
            {slots[s]}
          </button>
        ))}
      </div>
      {catalog ? (
        <>
          <div className="row">
            <button onClick={home}>‹ Назад</button>
            <button disabled={status === 'Обновление…'} onClick={refresh}>
              Обновить
            </button>
          </div>
          <small>{status}</small>
          <div className="row">
            <input
              type="search"
              placeholder="Поиск"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                go(0);
              }}
            />
            <Choice
              label="Ранг"
              value={tier}
              options={ranks}
              empty="Все ранги"
              onChange={(s) => {
                rank(s);
                go(0);
              }}
            />
          </div>
          {list.length > 4 && (
            <div className="row">
              <button disabled={!page} onClick={() => go(page - 1)}>
                ‹
              </button>
              {page + 1} / {Math.ceil(list.length / 4)}
              <button
                disabled={(page + 1) * 4 >= list.length}
                onClick={() => go(page + 1)}
              >
                ›
              </button>
            </div>
          )}
          {list.length > 0 && (
            <div
              className="gear-carousel"
              key={slot + page + query + tier}
              tabIndex={0}
              aria-label="Карточки снаряжения"
            >
              {list.slice(page * 4, page * 4 + 4).map(entry)}
            </div>
          )}
          {!list.length && <p>Ничего не найдено</p>}
        </>
      ) : (
        <>
          <div className="row">
            <button className="gold" onClick={() => browse(true)}>
              Каталог
            </button>
            <button onClick={() => edit(blank(slot))}>+ Создать</button>
          </div>
          {current ? (
            <>
              <Effects
                key={current.id}
                hero={hero}
                update={update}
                id={'gear/' + current.id}
                item={current}
              />
              <Details x={current} level={level} />
              <div className="row">
                <button onClick={() => edit(current)}>Изменить</button>
                <button onClick={() => apply(current, false)}>Снять</button>
              </div>
            </>
          ) : !strike?.active ? (
            <p>
              {slot === 'off' && two
                ? 'Обе руки заняты · ' + two.title
                : 'Не экипировано'}
            </p>
          ) : null}
          {strike && (
            <>
              <Details x={strike} level={level} classWeapon />
              <Choice
                label="Характеристика удара бойца"
                value={strike.trait}
                options={traits}
                empty=""
                onChange={(trait) =>
                  update({
                    values: { ...hero.values, 'Характеристика удара бойца': trait },
                  })
                }
              />
            </>
          )}
          <details className="reserve" key={slot}>
            <summary>Запас · {reserve.length}</summary>
            {reserve.length > 0 && (
              <div
                className="gear-carousel"
                tabIndex={0}
                aria-label="Предметы в запасе"
              >
                {reserve.map(entry)}
              </div>
            )}
            {!reserve.length && (
              <small>
                Добавьте предмет из каталога или снимите экипированный.
              </small>
            )}
          </details>
        </>
      )}
    </>
  );
}
import { CatalogImage } from './CatalogImage';
