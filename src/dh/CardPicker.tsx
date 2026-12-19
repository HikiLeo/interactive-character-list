import { useRef, useState } from 'react';
import { CatalogImage } from './CatalogImage';
import type { Card } from './catalog';

export function CardGallery({
  label,
  cards,
  value,
  onSelect,
  owned = [],
}: {
  label: string;
  cards: Card[];
  value?: string;
  onSelect: (id: string) => void;
  owned?: string[];
}) {
  const reel = useRef<HTMLDivElement>(null);
  function slide(direction: number) {
    const element = reel.current;
    if (!element) return;
    element.scrollBy({
      left: direction * element.clientWidth,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  return (
    <section className="card-gallery" aria-label={label}>
      {cards.length > 1 && (
        <div className="row card-gallery-nav">
          <button
            type="button"
            aria-label={label + ' · Назад'}
            onClick={() => slide(-1)}
          >
            ‹
          </button>
          <small>{cards.length} карт</small>
          <button
            type="button"
            aria-label={label + ' · Вперёд'}
            onClick={() => slide(1)}
          >
            ›
          </button>
        </div>
      )}
      <div
        className="gear-carousel"
        ref={reel}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            slide(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
        tabIndex={0}
        aria-label={label + ' · Прокручиваемые карточки'}
      >
        {cards.map((card) => (
          <button
            type="button"
            key={card.id}
            className="entry gear-option card-choice"
            aria-label={
              (value === undefined ? 'Открыть ' : 'Выбрать ') + card.title
            }
            aria-pressed={value === undefined ? undefined : value === card.id}
            onClick={() => onSelect(card.id)}
          >
            <CatalogImage src={card.image} />
            <strong>{card.title}</strong>
            <small>
              {owned.includes(card.id) && 'У героя · '}
              {card.info}
            </small>
            <span className="card-excerpt">{card.body}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function CardPicker({
  label,
  cards,
  value,
  onSelect,
}: {
  label: string;
  cards: Card[];
  value: string;
  onSelect: (id: string) => void;
}) {
  const [query, search] = useState('');
  const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е');
  const results = cards.filter((c) =>
    normalize([c.title, c.info, c.body].join(' ')).includes(
      normalize(query.trim()),
    ),
  );
  const selected = cards.find((c) => c.id === value);
  return (
    <section className="card-picker">
      <strong>{label}</strong>
      {cards.length > 8 && (
        <input
          type="search"
          aria-label={label + ' · Поиск'}
          placeholder="Название или текст карты"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      {results.length ? (
        <CardGallery
          key={query}
          label={label}
          cards={results}
          value={value}
          onSelect={onSelect}
        />
      ) : (
        <small>Подходящих карточек нет</small>
      )}
      {selected && (
        <details className="reserve" key={selected.id}>
          <summary>Описание · {selected.title}</summary>
          <article>{selected.body}</article>
        </details>
      )}
    </section>
  );
}
