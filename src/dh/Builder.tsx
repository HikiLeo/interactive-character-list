import { useRef, useState } from 'react';
import {
  ability,
  draft,
  newPart,
  describe,
  kinds,
  timings,
  durations,
  recovery,
  type Ability,
  type Part,
} from './abilities';
import { traits } from './model';
import { targets } from './rules';
import './builder.css';

function Pick<T extends string>({
  label,
  value,
  list,
  set,
}: {
  label: string;
  value: T;
  list: readonly T[];
  set: (v: T) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value as T)}>
        {list.map((v) => (
          <option key={v} value={v}>
            {v || 'Без множителя'}
          </option>
        ))}
      </select>
    </label>
  );
}
function PartEditor({
  p,
  set,
}: {
  p: Part;
  set: (patch: Partial<Part>) => void;
}) {
  const bonus = p.kind === 'Бонус',
    weapon = p.kind === 'Оружие',
    heal = p.kind === 'Восстановить';
  return (
    <>
      <Pick
        label="Эффект"
        value={p.kind}
        list={kinds}
        set={(k) =>
          set({
            ...newPart(k),
            target: k === 'Восстановить' ? 'Стресс' : 'Урон',
          })
        }
      />
      {(bonus || heal) && (
        <Pick
          label="Что изменить"
          value={p.target}
          list={
            heal ? recovery : targets.filter((t) => !t.includes('этим оружием'))
          }
          set={(target) => set({ target })}
        />
      )}
      {bonus && (
        <Pick
          label="Умножить на"
          value={p.scale}
          list={['', 'Уровень', 'Мастерство', ...traits]}
          set={(scale) => set({ scale })}
        />
      )}
      {(bonus || heal || p.kind === 'Кости урона') && (
        <label>
          {bonus ? 'Поправка' : 'Количество'}
          <input
            required
            type="number"
            min={bonus ? -99 : 1}
            max={99}
            value={p.amount || ''}
            onChange={(e) => set({ amount: Number(e.target.value) })}
          />
        </label>
      )}
      {(weapon || p.kind === 'Кости урона') && (
        <Pick
          label="Кость урона"
          value={p.die}
          list={['d4', 'd6', 'd8', 'd10', 'd12', 'd20'] as const}
          set={(die) => set({ die })}
        />
      )}
      {weapon && (
        <>
          <Pick
            label="Характеристика"
            value={p.trait}
            list={traits}
            set={(trait) => set({ trait })}
          />
          <Pick
            label="Дистанция"
            value={p.range}
            list={['Вплотную', 'Близко', 'Средне', 'Далеко', 'Очень далеко']}
            set={(range) => set({ range })}
          />
        </>
      )}
      {(weapon || p.kind === 'Подсказка') && (
        <label className="wide">
          {weapon ? 'Название оружия' : 'Подсказка'}
          <input
            required
            pattern=".*\S.*"
            value={p.text}
            onChange={(e) => set({ text: e.target.value })}
          />
        </label>
      )}
    </>
  );
}
export function Builder({
  name,
  list,
  save,
}: {
  name: string;
  list: Ability[];
  save: (list: Ability[]) => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [a, set] = useState(() => draft(name));
  function patch(change: Partial<Ability>) {
    set({ ...a, ...change });
  }
  function open(value: Ability) {
    set(value);
    modal.current?.showModal();
  }
  const passive = a.duration === 'Постоянно';
  const problem =
    passive &&
    (a.price || a.limit || a.parts.some((p) => p.kind === 'Восстановить'))
      ? 'Для оплаты, лимита или восстановления выберите временный эффект.'
      : a.duration === 'Мгновенно' &&
          a.parts.some((p) => !['Восстановить', 'Подсказка'].includes(p.kind))
        ? 'Мгновенно доступны восстановление и подсказка. Для остальных эффектов выберите срок.'
        : '';
  return (
    <>
      {list.map((x) => (
        <button key={x.id} onClick={() => open(x)}>
          Изменить · {x.name}
          <small>{x.parts.map(describe).join(' · ')}</small>
        </button>
      ))}
      <button onClick={() => open(draft(name))}>＋ Создать способность</button>
      <dialog
        className="abilityBox"
        ref={modal}
        aria-label="Конструктор способностей"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const value = ability.parse({ ...a, active: false });
            save(
              list.some((x) => x.id === a.id)
                ? list.map((x) => (x.id === a.id ? value : x))
                : [...list, value],
            );
            modal.current?.close();
          }}
        >
          <header>
            <b>{name}</b>
            <button type="button" onClick={() => modal.current?.close()}>
              Отмена
            </button>
          </header>
          <section>
            <label className="wide">
              Название способности
              <input
                required
                pattern=".*\S.*"
                value={a.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
            <Pick
              label="Длительность"
              value={a.duration}
              list={durations}
              set={(duration) => patch({ duration })}
            />
            <Pick
              label="Условие листа"
              value={a.condition}
              list={ability.shape.condition.options}
              set={(condition) => patch({ condition })}
            />
            {!passive && (
              <Pick
                label="Когда применять"
                value={a.timing}
                list={timings}
                set={(timing) => patch({ timing })}
              />
            )}
            <label className="wide">
              Уточнение для игрока
              <input
                placeholder="Например, цель вплотную"
                value={a.requirement}
                onChange={(e) => patch({ requirement: e.target.value })}
              />
            </label>
            <label>
              Цена · 0 бесплатно
              <input
                type="number"
                min="0"
                max="99"
                value={a.price || ''}
                placeholder="0"
                onChange={(e) => patch({ price: Number(e.target.value) })}
              />
            </label>
            <Pick
              label="Ресурс"
              list={recovery}
              value={a.cost}
              set={(cost) => patch({ cost })}
            />
            <label>
              Лимит применений
              <input
                type="number"
                min="0"
                max="999"
                placeholder="Без лимита"
                value={a.limit || ''}
                onChange={(e) => patch({ limit: Number(e.target.value) })}
              />
            </label>
            {!!a.limit && (
              <label>
                Сброс
                <select
                  value={a.reset}
                  onChange={(e) =>
                    patch({ reset: e.target.value as Ability['reset'] })
                  }
                >
                  <option value="short">Любой отдых</option>
                  <option value="long">Долгий отдых</option>
                  <option value="session">Новая сессия</option>
                </select>
              </label>
            )}
          </section>
          {a.parts.map((p, i) => (
            <section key={i}>
              <PartEditor
                p={p}
                set={(change) =>
                  patch({
                    parts: a.parts.map((q, j) =>
                      j === i ? { ...p, ...change } : q,
                    ),
                  })
                }
              />
              {a.parts.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    patch({ parts: a.parts.filter((_, j) => i !== j) })
                  }
                >
                  Убрать эффект
                </button>
              )}
            </section>
          ))}
          <button
            type="button"
            onClick={() => patch({ parts: [...a.parts, newPart()] })}
          >
            ＋ Ещё эффект
          </button>
          {list.some((x) => x.id === a.id) && (
            <div className="row">
              <button
                type="button"
                onClick={() =>
                  patch({
                    id: crypto.randomUUID(),
                    name: a.name + ' (копия)',
                    used: 0,
                    active: false,
                  })
                }
              >
                Создать копию
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Удалить «' + a.name + '»?')) {
                    save(list.filter((x) => x.id !== a.id));
                    modal.current?.close();
                  }
                }}
              >
                Удалить
              </button>
            </div>
          )}
          <footer>
            <small>{problem || a.parts.map(describe).join(' · ')}</small>
            <button className="gold" disabled={!!problem || !a.name.trim()}>
              Сохранить
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
