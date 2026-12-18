import { useState } from 'react';
import { ChevronRight, Plus, ArrowLeft } from 'lucide-react';
import cards from './cards.json';
import { kinds, type Editor } from './model';
export function Cards({ hero, update }: Editor) {
  const [mode, setMode] = useState(hero.cards.length ? 'В игре' : 'Каталог');
  const [kind, category] = useState('class');
  const [domain, filter] = useState('');
  const [level, limit] = useState('');
  const [query, search] = useState('');
  const [selected, show] = useState<(typeof cards)[number]>();
  const [page, go] = useState(0);
  const catalog = mode === 'Каталог';
  const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е');
  const list = cards.filter(
    (c) =>
      (catalog
        ? c.kind === kind &&
          (kind !== 'domain-card' ||
            ((!domain || domain === c.domain) && (!level || level === c.level)))
        : hero.cards.includes(c.id) &&
          hero.vault.includes(c.id) === (mode === 'Запас')) &&
      normalize([c.title, c.info, c.body].join(' ')).includes(
        normalize(query.trim()),
      ),
  );
  function switchTo(m: string) {
    setMode(m);
    search('');
    go(0);
    show(undefined);
  }
  if (selected) {
    const { id, title, info, body, path } = selected;
    const owned = hero.cards.includes(id);
    const stored = hero.vault.includes(id);
    const without = hero.vault.filter((x) => x !== id);
    return (
      <>
        <div className="row">
          <button onClick={() => show(undefined)}>
            <ArrowLeft />
            {mode}
          </button>
          {owned ? (
            <>
              <button
                onClick={() => {
                  update({ vault: stored ? without : [...without, id] });
                  switchTo(stored ? 'В игре' : 'Запас');
                }}
              >
                {stored ? 'В игру' : 'В запас'}
              </button>
              <button
                onClick={() => {
                  if (confirm('Убрать карту «' + title + '»?')) {
                    update({
                      cards: hero.cards.filter((x) => x !== id),
                      vault: without,
                    });
                    switchTo(mode);
                  }
                }}
              >
                Убрать
              </button>
            </>
          ) : (
            <button
              className="gold"
              onClick={() => {
                update({ cards: [...hero.cards, id] });
                show(undefined);
              }}
            >
              <Plus />
              Добавить
            </button>
          )}
        </div>
        <article>
          <h2>{title}</h2>
          <small>{info}</small>
          <p>{body}</p>
          <a
            target="_blank"
            rel="noreferrer"
            href={'https://ru.daggerheart.su' + path}
          >
            ru.daggerheart.su ↗
          </a>
        </article>
      </>
    );
  }
  return (
    <>
      <div className="row">
        {['В игре', 'Запас', 'Каталог'].map((m) => (
          <button key={m} aria-pressed={m === mode} onClick={() => switchTo(m)}>
            {m}
          </button>
        ))}
      </div>
      {catalog && (
        <div className="row">
          <select
            aria-label="Тип карты"
            value={kind}
            onChange={(e) => {
              category(e.target.value);
              switchTo(mode);
            }}
          >
            {Object.entries(kinds).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
          {kind === 'domain-card' && (
            <>
              <select
                aria-label="Домен"
                value={domain}
                onChange={(e) => {
                  filter(e.target.value);
                  go(0);
                }}
              >
                <option value="">Все домены</option>
                {Array.from(
                  new Set(
                    cards.filter((c) => c.kind === kind).map((c) => c.domain),
                  ),
                ).map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <select
                aria-label="Уровень"
                value={level}
                onChange={(e) => {
                  limit(e.target.value);
                  go(0);
                }}
              >
                <option value="">Все ур.</option>
                {Array.from({ length: 10 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Ур. {i + 1}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      )}
      <input
        type="search"
        placeholder="Название или текст карты"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          go(0);
        }}
      />
      {list.length > 5 && (
        <div className="row">
          <button disabled={!page} onClick={() => go(page - 1)}>
            ‹
          </button>
          {page + 1} / {Math.ceil(list.length / 5)}
          <button
            disabled={(page + 1) * 5 >= list.length}
            onClick={() => go(page + 1)}
          >
            ›
          </button>
        </div>
      )}
      {!list.length && <p>Карт нет. Проверьте фильтры или откройте каталог.</p>}
      {list.slice(page * 5, page * 5 + 5).map((c) => (
        <button className="entry" key={c.id} onClick={() => show(c)}>
          <span>
            {hero.cards.includes(c.id) && '✓ '}
            {c.title}
            <small>
              {kinds[c.kind as keyof typeof kinds]} · {c.info}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
      <small>Источник · ru.daggerheart.su</small>
    </>
  );
}
