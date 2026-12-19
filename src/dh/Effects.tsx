import { QuickWeapons, attackDice } from './Battle';
import { Builder } from './Builder';
import { AbilityButtons } from './AbilityButtons';
import { running, describe } from './abilities';
import type { ActionResource } from './action-cost';
import { CardAction } from './CardAction';
import { Damage } from './Damage';
import { isWeaponAttack, preparedDamage } from './damage-roll';
import { Changes } from './Totals';
import { resetCounters } from './rest';
import { useState } from 'react';
import { Choice } from './Choice';
import { traits, type Editor } from './model';
import {
  defaults,
  configured,
  plus,
  signed,
  tags,
  targets,
  type Rule,
  type Source,
  type calculate,
} from './rules';
import type { Item } from './gear';
export function EffectInput({
  add,
}: {
  add: (e: Rule['effects'][number]) => void;
}) {
  const [target, pick] = useState('Уклонение');
  const [amount, set] = useState('1');
  const [scale, select] = useState('');
  const [condition, setCondition] = useState<'' | 'unarmored' | 'unarmed'>('');
  return (
    <>
      <Choice
        label="Что изменить"
        value={target}
        options={targets}
        empty=""
        onChange={pick}
      />
      <div className="row">
        <input
          aria-label="Величина"
          type="number"
          value={amount}
          onChange={(e) => set(e.target.value)}
        />
        ×
        <Choice
          label="Множитель"
          value={scale}
          options={[...traits, 'Уровень', 'Половина Проворности']}
          empty="1"
          onChange={select}
        />
      </div>
      <select
        aria-label="Условие бонуса"
        value={condition}
        onChange={(e) => setCondition(e.target.value as typeof condition)}
      >
        <option value="">Пока источник активен</option>
        <option value="unarmored">Без доспеха</option>
        <option value="unarmed">Без оружия</option>
      </select>
      <button
        disabled={!Number(amount)}
        onClick={() =>
          add({
            ...plus(target, Number(amount), scale),
            condition: condition || undefined,
          })
        }
      >
        Добавить бонус
      </button>
    </>
  );
}
export function Effects({
  hero,
  update,
  id,
  item,
  card,
}: Editor & { id: string; item?: Item; card?: import('./catalog').Card }) {
  const [text, set] = useState('');
  const [counterName, nameCounter] = useState('');
  const [counterMax, maxCounter] = useState('1');
  const preset = defaults(id, item, card);
  const stored = hero.rules?.[id];
  const data = configured(stored, preset);
  function save(patch: Partial<Rule>) {
    update({ rules: { ...hero.rules, [id]: { ...data, ...patch } } });
  }
  const all = new Set([
    ...tags,
    ...Object.values(hero.rules ?? {}).flatMap((r) => r.tags),
  ]);
  function toggle(t: string) {
    save({
      tags: data.tags.includes(t)
        ? data.tags.filter((x) => x !== t)
        : [...data.tags, t],
    });
  }
  return (
    <>
      <Changes id={id} />
      <Builder
        name={item?.title || card?.title || id}
        list={data.abilities ?? []}
        save={(abilities) => save({ abilities })}
      />
      <details className="reserve">
        <summary>
          Бонусы и теги · {data.effects.length} / {data.tags.length}
        </summary>
        <div className="stack">
          <small>
            {item
              ? item.active
                ? 'Экипировано'
                : 'Бонусы выключены · экипируйте предмет'
              : !hero.cards.includes(id)
                ? 'Бонусы выключены · добавьте карту герою'
                : hero.vault.includes(id)
                  ? 'Бонусы выключены · верните карту в игру'
                  : 'Карта в игре'}
          </small>

          <div className="chips">
            {[...all].map((t) => (
              <button
                key={t}
                aria-pressed={data.tags.includes(t)}
                onClick={() => toggle(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {data.effects.map((e, i) => (
            <div key={i} className="effect-line">
              <span>
                {e.target} {signed(e.amount)} {e.scale && '× ' + e.scale}
              </span>
              <button
                aria-label={'Удалить бонус ' + e.target}
                onClick={() =>
                  save({ effects: data.effects.filter((_, j) => j !== i) })
                }
              >
                ×
              </button>
            </div>
          ))}
          <EffectInput add={(e) => save({ effects: [...data.effects, e] })} />
          {data.counter ? (
            <>
              <select
                aria-label="Сброс счётчика"
                value={data.counter.reset ?? 'short'}
                onChange={(e) =>
                  save({
                    counter: {
                      ...data.counter!,
                      reset: e.target.value as 'short' | 'long' | 'session',
                    },
                  })
                }
              >
                <option value="short">При любом отдыхе</option>
                <option value="long">При продолжительном отдыхе</option>
                <option value="session">В начале сессии</option>
              </select>
              <button onClick={() => save({ counter: undefined })}>
                Удалить счётчик · {data.counter.label}
              </button>
            </>
          ) : (
            <>
              <div className="row">
                <input
                  placeholder="Название счётчика"
                  value={counterName}
                  onChange={(e) => nameCounter(e.target.value)}
                />
                <input
                  type="number"
                  aria-label="Максимум счётчика"
                  min="1"
                  max="999"
                  value={counterMax}
                  onChange={(e) => maxCounter(e.target.value)}
                />
              </div>
              <button
                disabled={
                  !counterName.trim() ||
                  !Number.isInteger(+counterMax) ||
                  +counterMax < 1 ||
                  +counterMax > 999
                }
                onClick={() =>
                  save({
                    counter: {
                      label: counterName.trim(),
                      max: +counterMax,
                      value: 0,
                    },
                  })
                }
              >
                Добавить счётчик
              </button>
            </>
          )}
          <div className="row">
            <input
              placeholder="Свой тег"
              value={text}
              maxLength={40}
              onChange={(e) => set(e.target.value)}
            />
            <button
              disabled={
                !text.trim() ||
                ['Все', 'Без тегов', ...data.tags].includes(text.trim())
              }
              onClick={() => {
                toggle(text.trim());
                set('');
              }}
            >
              Добавить
            </button>
          </div>
        </div>
      </details>
    </>
  );
}
export function Actions({
  openProgress,
  gear,
  selected,
  select,
  editor,
  active,
  result,
  roll,
  count,
  rest,
  combo,
  dimLight,
  toggleLight,
  spend,
  modes,
  endMode,
}: {
  openProgress: () => void;
  selected: string;
  select: (id: string) => void;
  gear: Item[];
  editor: Editor;
  active: Source[];
  result: ReturnType<typeof calculate>;
  roll: (trait: string, bonus: number) => void;
  count: (source: Source, value: number) => void;
  rest: (event: Parameters<typeof resetCounters>[1]) => void;
  combo: number;
  dimLight: boolean;
  toggleLight: () => void;
  spend: (
    resource: ActionResource,
    amount?: number,
    tracked?: Source,
    action?: NonNullable<Source['actions']>[number],
    source?: Source,
  ) => void;
  modes: Record<string, string>;
  endMode: (id?: string, ids?: string[], event?: string) => void;
}) {
  const [view, changeView] = useState('Бой');
  const [tag, pick] = useState('Атака');
  const [alternateTrait, setAlternateTrait] = useState('');
  const [precisionTrait, setPrecisionTrait] = useState('Искусность');

  const [close, set] = useState(false);
  const armed = (id: string) =>
    active.some((s) => s.id === id) ? modes[id] : undefined;

  const { values: v, lines } = result;
  const weapons = active.flatMap((s) =>
    s.weapon && (s.weapon.id !== 'ego-blade' || Number(v.Влияние || 0) <= 0)
      ? [s.weapon]
      : [],
  );
  const weapon = weapons.find((w) => w.id === selected) ?? weapons[0];
  const prepared = preparedDamage(weapon?.id, armed, Number(v.Сила || 0));
  const versatile = active.some(
    (s) => s.id === 'domain-card/versatile-fighter',
  );
  const attackTrait =
    versatile && alternateTrait ? alternateTrait : weapon?.trait;
  const precision =
    isWeaponAttack(weapon?.id) &&
    active.some((source) => source.id === 'domain-card/cruel-precision');
  const nearby = weapon ? weapon.range === 'Вплотную' : close;
  const weaponSource = weapon
    ? 'gear/' + weapon.id.replace(/^(alternate|divine)\//, '')
    : '';
  const weaponBonus = (target: string) =>
    lines
      .filter((l) => l.id === weaponSource && l.target === target)
      .reduce((sum, l) => sum + l.value, 0);
  const attackBonus = Number(v.Атака || 0) + weaponBonus('Атака этим оружием');
  const damage =
    Number(v.Урон || 0) +
    prepared.bonus +
    (precision ? Number(v[precisionTrait] || 0) : 0) +
    weaponBonus('Урон этим оружием') +
    (nearby ? Number(v['Урон вплотную'] || 0) : 0) +
    (nearby && weapon?.slot === 'main'
      ? Number(v['Урон основного оружия вплотную'] || 0)
      : 0);
  const filters = [
    ...new Set([...tags, ...active.flatMap((s) => s.tags), 'Без тегов', 'Все']),
  ];
  const list = active
    .filter((s) => !s.id.startsWith('advance/') || s.tags.length)
    .filter(
      (s) =>
        tag === 'Все' ||
        (tag === 'Без тегов' ? !s.tags.length : s.tags.includes(tag)),
    );
  return (
    <>
      {view !== 'Бой' && (
        <button className="returnBattle" onClick={() => changeView('Бой')}>
          ‹ К бою · {view}
        </button>
      )}
      {view === 'Бой' && (
        <QuickWeapons
          gear={gear}
          editor={editor}
          fighter={!!combo}
          choose={select}
        />
      )}
      {view === 'Бой' && (
        <>
          {weapon ? (
            weapons.length > 1 ? (
              <select
                aria-label="Оружие"
                value={weapon.id}
                onChange={(e) => select(e.target.value)}
              >
                {weapons.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title} · {w.range}
                  </option>
                ))}
              </select>
            ) : null
          ) : (
            <button aria-pressed={close} onClick={() => set(!close)}>
              Вплотную · {close ? 'да' : 'нет'}
            </button>
          )}
          {weapon && versatile && (
            <Choice
              label="Характеристика атаки"
              options={traits}
              value={alternateTrait}
              empty="Характеристика оружия"
              onChange={setAlternateTrait}
            />
          )}
          {precision && (
            <Choice
              label="Характеристика жестокой точности"
              value={precisionTrait}
              options={['Искусность', 'Проворность']}
              empty=""
              onChange={setPrecisionTrait}
            />
          )}
          {attackTrait && (
            <button
              className="gold strike"
              disabled={
                weapon?.id === 'linked/ribbet' &&
                Number(v.Стресс || 0) >= Number(v['Стресс макс.'] || 0)
              }
              onClick={() => {
                if (weapon?.id === 'linked/ribbet') {
                  if (!confirm('Отметить 1 Стресс за атаку языком?')) return;
                  spend('Стресс');
                }
                roll(attackTrait, attackBonus);
              }}
            >
              <span>Атака · {attackTrait}</span>
              <b>
                {attackDice(
                  active,
                  dimLight,
                  modes,
                  Number(v['Кость гибридной формы'] || 0),
                )}{' '}
                {signed(Number(v[attackTrait] || 0) + attackBonus)}
              </b>
            </button>
          )}
          {
            <Damage
              parts={running(active).flatMap((a) => a.parts)}
              key={weapon?.id}
              formula={weapon?.damage ?? ''}
              bonus={damage}
              mastery={
                Number(v.Мастерство) + Number(v['Мастерство урона'] || 0)
              }
              feature={weapon?.feature}
              extraD4={nearby ? Number(v['Доп. d4 вплотную'] || 0) : 0}
              hybridDie={Number(v['Кость гибридной формы'] || 0)}
              canRerollLow={active.some(
                (s) => s.id === 'domain-card/not-good-enough',
              )}
              smite={prepared.smite}
              consume={() => {
                endMode(undefined, prepared.consumed, 'damage');
              }}
              openProgress={openProgress}
              combo={nearby ? combo : 0}
            />
          }
        </>
      )}
      {view === 'Бой' && (
        <>
          <div className="phase">
            <small>До атаки</small>
            <AbilityButtons
              phase="before"
              active={active}
              editor={editor}
              values={v}
            />
            {running(active).some((a) => a.duration === 'До конца атаки') &&
              !running(active).some((a) => a.duration === 'До урона') && (
                <button
                  onClick={() => endMode(undefined, [], 'До конца атаки')}
                >
                  Промах
                </button>
              )}
          </div>
          <div className="phase">
            <small>Попадание</small>
            <AbilityButtons
              phase="hit"
              active={active}
              editor={editor}
              values={v}
            />
          </div>

          <div className="battleNav">
            {[
              'Защита',
              'Все способности',
              'Отдых',
              'Другие действия',
              'Бонусы',
            ].map((t) => (
              <button
                key={t}
                onClick={() => {
                  pick(
                    t === 'Защита'
                      ? 'Защита'
                      : t === 'Другие действия'
                        ? 'Поддержка'
                        : 'Все',
                  );
                  changeView(t);
                }}
              >
                {t === 'Бонусы' ? 'Расчёт бонусов · ' + lines.length : t}
              </button>
            ))}
          </div>
        </>
      )}
      {view === 'Отдых' && (
        <>
          {' '}
          <details open className="reserve">
            <summary>Отдых и сессия</summary>
            <div className="stack">
              {(
                [
                  ['short', 'Короткий отдых'],
                  ['long', 'Продолжительный отдых'],
                  ['session', 'Новая сессия'],
                ] as const
              ).map(([event, label]) => (
                <button
                  key={event}
                  onClick={() => {
                    if (
                      confirm(label + ' · сбросить соответствующие счётчики?')
                    )
                      rest(event);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </details>
          {Object.keys(modes).length > 0 && (
            <button onClick={() => endMode()}>
              Завершить все формы и временные эффекты
            </button>
          )}
        </>
      )}
      {view === 'Бонусы' && (
        <details open className="reserve">
          <summary>Расчёт бонусов · {lines.length}</summary>
          {running(active).map((a) => (
            <p key={a.id}>
              {a.name} · {a.parts.map(describe).join(' · ')}
            </p>
          ))}
          {lines.map((l, i) => (
            <p key={i}>
              {l.target} {signed(l.value)} · {l.source}
              {l.target === 'Урон вплотную' && !nearby
                ? ' (вне дистанции)'
                : ''}
              {l.target === 'Урон основного оружия вплотную' &&
              (!nearby || weapon?.slot !== 'main')
                ? ' (не применяется к выбранной атаке)'
                : ''}
            </p>
          ))}
        </details>
      )}
      {['Все способности', 'Защита', 'Другие действия'].includes(view) && (
        <>
          {view === 'Другие действия' && (
            <button aria-pressed={dimLight} onClick={toggleLight}>
              Полумрак или темнота
            </button>
          )}
          <div className="chips">
            {filters.map((t) => (
              <button key={t} aria-pressed={t === tag} onClick={() => pick(t)}>
                {t}
              </button>
            ))}
          </div>
          <AbilityButtons
            active={
              view === 'Защита'
                ? active.map((s) => ({
                    ...s,
                    abilities: s.abilities?.filter(
                      (a) => a.timing === 'Защита',
                    ),
                  }))
                : list
            }
            editor={editor}
            values={v}
          />
          {!list.length && (
            <small>
              Добавьте тег в разделе «Бонусы и теги» карты или предмета.
            </small>
          )}
          {list.map((s) => (
            <details className="reserve" key={s.id}>
              <summary>{s.title}</summary>
              <article>{s.body || 'Нет описания'}</article>
              {modes[s.id] && (
                <button onClick={() => endMode(s.id)}>Завершить эффект</button>
              )}
              {s.linkedItems?.map((item) => (
                <small key={item}>Связанный предмет · {item}</small>
              ))}
              {s.actions?.map((action) => (
                <CardAction
                  key={action.label}
                  action={action}
                  values={v}
                  unavailable={
                    (!!action.track &&
                      !!s.counter &&
                      s.counter.value >= s.counter.max) ||
                    (action.mode === 'rage' && modes[s.id] === 'rage2')
                  }
                  apply={(amount) =>
                    spend(
                      action.cost,
                      amount,
                      action.track ? s : undefined,
                      action,
                      s,
                    )
                  }
                />
              ))}
              {s.counter && (
                <div className="row">
                  <button
                    aria-label="Уменьшить"
                    disabled={s.counter.value <= 0}
                    onClick={() => count(s, s.counter!.value - 1)}
                  >
                    −
                  </button>
                  <span>
                    {s.counter.label} {s.counter.value}/{s.counter.max}
                  </span>
                  <button
                    aria-label="Увеличить"
                    disabled={s.counter.value >= s.counter.max}
                    onClick={() => count(s, s.counter!.value + 1)}
                  >
                    +
                  </button>
                </div>
              )}
            </details>
          ))}
        </>
      )}
    </>
  );
}
