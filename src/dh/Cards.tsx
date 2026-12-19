import { domainHand, placeCards } from './hand';
import { CardGallery } from './CardPicker';
import { Effects } from './Effects';
import { useState } from 'react';
import { Plus, ArrowLeft } from 'lucide-react';
import { merge, type Card } from './catalog';
import { CardForm } from './CardForm';
import { kinds, type Editor } from './model';
export function Cards({
  hero,
  update,
  cards,
  status,
  refresh,
}: Editor & { cards: Card[]; status: string; refresh: () => void }) {
  const [mode, setMode] = useState(hero.cards.length ? 'В игре' : 'Каталог');
  const [kind, category] = useState('class');
  const [domain, filter] = useState('');
  const [level, limit] = useState('');
  const [query, search] = useState('');
  const [selectedId, show] = useState<string>();
  const selected = cards.find((c) => c.id === selectedId);
  const [draft, edit] = useState<Card>();
  const hand = domainHand(hero, cards);
  const [swap, chooseSwap] = useState('');
  const custom = hero.custom ?? [];
  const own = (id: string) => custom.some((c) => c.id === id);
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
    chooseSwap('');
    setMode(m);
    search('');
    go(0);
    show(undefined);
  }
  if (draft)
    return (
      <CardForm
        domains={cards
          .filter((c) => c.kind === 'domain-card')
          .map((c) => c.domain)}
        initial={draft}
        cancel={() => edit(undefined)}
        save={(card) => {
          update({
            custom: merge(custom, [card]),
            ...placeCards(hero, [card, ...cards], [card.id]),
          });
          edit(undefined);
          switchTo(hero.vault.includes(card.id) ? 'Запас' : 'В игре');
          show(card.id);
        }}
      />
    );
  if (selected) {
    const { id, title, info, body, path } = selected;
    const full = selected.kind === 'domain-card' && hand.length >= 5;
    const owned = hero.cards.includes(id);
    const stored = hero.vault.includes(id);
    const without = hero.vault.filter((x) => x !== id);
    function updatePlacement(patch: Partial<Editor['hero']>) {
      const modes = { ...hero.modes };
      delete modes[id];
      update({ ...patch, modes });
    }
    return (
      <>
        {stored && full && (
          <label>
            Рука заполнена · отправить в запас
            <select
              aria-label="Заменить карту"
              value={swap}
              onChange={(e) => chooseSwap(e.target.value)}
            >
              <option value="">Выберите карту</option>
              {hand.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="row">
          <button onClick={() => show(undefined)}>
            <ArrowLeft />
            {mode}
          </button>
          {owned ? (
            <>
              <button
                disabled={stored && full && !hand.some((c) => c.id === swap)}
                onClick={() => {
                  if (stored && full) {
                    const modes = { ...hero.modes };
                    delete modes[swap];
                    delete modes[id];
                    update({ vault: [...without, swap], modes });
                    chooseSwap('');
                  } else
                    updatePlacement({
                      vault: stored ? without : [...without, id],
                    });
                  switchTo(stored ? 'В игре' : 'Запас');
                }}
              >
                {stored ? 'В игру' : 'В запас'}
              </button>
              <button
                onClick={() => {
                  if (confirm('Убрать карту «' + title + '»?')) {
                    updatePlacement({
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
                update(placeCards(hero, cards, [id]));
                if (full) switchTo('Запас');
                show(undefined);
              }}
            >
              <Plus />
              {full ? 'Добавить в запас' : 'Добавить'}
            </button>
          )}
        </div>
        <button onClick={() => edit(selected)}>Редактировать</button>
        <Effects key={id} hero={hero} update={update} id={id} card={selected} />
        <article>
          <CatalogImage src={selected.image} />
          <h2>{title}</h2>
          <small>
            {own(id) && 'Своя карта · '}
            {info}
          </small>
          <p>{body}</p>
          {path && (
            <a
              target="_blank"
              rel="noreferrer"
              href={'https://ru.daggerheart.su' + path}
            >
              ru.daggerheart.su ↗
            </a>
          )}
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
      <div className="row">
        <button
          onClick={() =>
            edit({
              id: 'local/' + crypto.randomUUID(),
              kind,
              title: '',
              body: '',
              info: '',
              domain: '',
              level: '',
              path: '',
            })
          }
        >
          + Своя карта
        </button>
        <button disabled={status === 'Обновление…'} onClick={refresh}>
          Обновить
        </button>
      </div>
      <small role="status">{status}</small>
      <strong>Домены в руке · {hand.length}/5</strong>
      {hand.length > 5 && <small>Перенесите лишние карты в запас</small>}
      {!catalog && mode === 'В игре' && (
        <div className="chips">
          {hand.map((c) => (
            <button key={c.id} onClick={() => show(c.id)}>
              {c.title}
            </button>
          ))}
        </div>
      )}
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
                    cards
                      .filter((c) => c.kind === kind)
                      .map((c) => c.domain)
                      .filter(Boolean),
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
      {list.length > 0 && (
        <CardGallery
          key={
            mode +
            '|' +
            page +
            '|' +
            query +
            '|' +
            kind +
            '|' +
            domain +
            '|' +
            level
          }
          label={mode}
          cards={list.slice(page * 5, page * 5 + 5)}
          owned={hero.cards}
          onSelect={show}
        />
      )}
      <small>Источник · ru.daggerheart.su</small>
    </>
  );
}
import { CatalogImage } from './CatalogImage';
