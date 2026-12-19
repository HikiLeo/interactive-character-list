import { Damage } from './Damage';
import { Changes } from './Totals';
import { useState } from 'react';
import { Choice } from './Choice';
import { traits, type Editor } from './model';
import {
  defaults,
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
          options={[...traits, 'Уровень']}
          empty="1"
          onChange={select}
        />
      </div>
      <button
        disabled={!Number(amount)}
        onClick={() => add(plus(target, Number(amount), scale))}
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
}: Editor & { id: string; item?: Item }) {
  const [text, set] = useState('');
  const data = hero.rules?.[id] ?? defaults(id, item);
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
        <Changes id={id} />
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
  );
}
export function Actions({
  active,
  result,
  roll,
}: {
  active: Source[];
  result: ReturnType<typeof calculate>;
  roll: (trait: string) => void;
}) {
  const [tag, pick] = useState('Атака');
  const [selected, select] = useState('');
  const [close, set] = useState(false);
  const { values: v, lines } = result;
  const weapons = active.flatMap((s) => (s.weapon ? [s.weapon] : []));
  const weapon = weapons.find((w) => w.id === selected) ?? weapons[0];
  const nearby = weapon ? weapon.range === 'Вплотную' : close;
  const damage =
    Number(v.Урон || 0) + (nearby ? Number(v['Урон вплотную'] || 0) : 0);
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
  const combo = active.filter((x) => x.title.endsWith('· Кость комбо')).length;
  return (
    <>
      <div className="chips">
        {filters.map((t) => (
          <button key={t} aria-pressed={t === tag} onClick={() => pick(t)}>
            {t}
          </button>
        ))}
      </div>
      {tag === 'Атака' && (
        <>
          {weapon ? (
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
          ) : (
            <button aria-pressed={close} onClick={() => set(!close)}>
              Вплотную · {close ? 'да' : 'нет'}
            </button>
          )}
          <strong>
            Урон {weapon?.damage} {signed(damage)} · Мастерство {v.Мастерство}
          </strong>
          {weapon?.trait && (
            <button className="gold" onClick={() => roll(weapon.trait)}>
              Атака · {weapon.trait}{' '}
              {signed(Number(v[weapon.trait] || 0) + Number(v.Атака || 0))}
            </button>
          )}
          {
            <Damage
              key={weapon?.id}
              formula={weapon?.damage ?? ''}
              bonus={damage}
              mastery={Number(v.Мастерство)}
              combo={
                nearby &&
                (combo ||
                  v.Класс === 'Боец' ||
                  active.some((s) => s.title === 'Боец'))
                  ? 4 + combo * 2
                  : 0
              }
            />
          }
        </>
      )}
      <details className="reserve">
        <summary>Расчёт бонусов · {lines.length}</summary>
        {lines.map((l, i) => (
          <p key={i}>
            {l.target} {signed(l.value)} · {l.source}
            {l.target === 'Урон вплотную' && !nearby ? ' (вне дистанции)' : ''}
          </p>
        ))}
      </details>
      {!list.length && (
        <small>
          Добавьте тег в разделе «Бонусы и теги» карты или предмета.
        </small>
      )}
      {list.map((s) => (
        <details className="reserve" key={s.id}>
          <summary>{s.title}</summary>
          <article>{s.body || 'Нет описания'}</article>
        </details>
      ))}
    </>
  );
}
