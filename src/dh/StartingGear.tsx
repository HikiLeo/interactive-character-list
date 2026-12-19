import { useState } from 'react';
import { CatalogImage } from './CatalogImage';
import type { Item, Slot } from './gear';

const sections: Record<Slot, string> = {
  main: 'Основное',
  off: 'Вторая рука',
  armor: 'Доспех',
};
export function StartingGear({
  items,
  selected,
  change,
}: {
  items: Item[];
  selected: string[];
  change: (selected: string[]) => void;
}) {
  const [index, show] = useState(0);
  const slots = ['main', 'off', 'armor'] as const;
  const slot = slots[index];
  const main = items.find((x) => x.id === selected[0]);
  const blocked = slot === 'off' && main?.grip === 'Двуручное';
  const options = items.filter((x) => x.slot === slot && x.tier === '1');
  function choose(id: string) {
    const next = selected.slice();
    next[index] = id;
    if (slot === 'main' && items.find((x) => x.id === id)?.grip === 'Двуручное')
      next[1] = '';
    change(next);
  }
  return (
    <section className="starting-gear" aria-label="Стартовое снаряжение">
      <div className="row">
        {slots.map((type, i) => (
          <button key={type} aria-pressed={i === index} onClick={() => show(i)}>
            {sections[type]}
            {selected[i] ? ' ✓' : ''}
          </button>
        ))}
      </div>
      {blocked ? (
        <p>Вторая рука занята двуручным оружием.</p>
      ) : (
        <>
          <div className="row">
            <small>
              {items.find((x) => x.id === selected[index])?.title ??
                'Предмет не выбран'}
            </small>
            {selected[index] && (
              <button onClick={() => choose('')}>Снять выбор</button>
            )}
          </div>
          <div className="gear-carousel" key={slot} aria-label={sections[slot]}>
            {options.map((x) => (
              <article key={x.id} className="gear-option">
                <CatalogImage src={x.image} />
                <strong>{x.title}</strong>
                {slot === 'armor' ? (
                  <>
                    <small>
                      Пороги {x.major} / {x.severe} · Броня {x.score}
                    </small>
                    <small>
                      На 1-м уровне {Number(x.major) + 1} /{' '}
                      {Number(x.severe) + 1}
                    </small>
                  </>
                ) : (
                  <>
                    <small>
                      {x.damage} · {x.type}
                    </small>
                    <small>
                      {x.trait} · {x.range} · {x.grip}
                    </small>
                  </>
                )}
                {x.feature && <small>{x.feature}</small>}
                <button
                  aria-label={'Выбрать ' + x.title}
                  aria-pressed={selected[index] === x.id}
                  onClick={() => choose(x.id)}
                >
                  {selected[index] === x.id ? 'Выбрано' : 'Выбрать'}
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
