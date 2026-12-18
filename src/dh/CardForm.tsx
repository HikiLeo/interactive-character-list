import { useState } from 'react';
import type { Card } from './catalog';
import { kinds } from './model';
export function CardForm({
  initial,
  save,
  cancel,
}: {
  initial: Card;
  save: (card: Card) => void;
  cancel: () => void;
}) {
  const [draft, set] = useState({
    ...initial,
    info:
      initial.kind === 'domain-card'
        ? initial.info
            .split(' · ')
            .filter((x) => x !== initial.domain && x !== 'Ур. ' + initial.level)
            .join(' · ')
        : initial.info,
  });
  return (
    <form
      className="fields"
      onSubmit={(e) => {
        e.preventDefault();
        save({
          ...draft,
          title: draft.title.trim(),
          path: '',
          info:
            draft.kind === 'domain-card'
              ? [draft.domain, draft.level && 'Ур. ' + draft.level, draft.info]
                  .filter(Boolean)
                  .join(' · ')
              : draft.info,
        });
      }}
    >
      <div className="row wide">
        <button type="button" onClick={cancel}>
          Отмена
        </button>
        <button className="gold" disabled={!draft.title.trim()}>
          Сохранить
        </button>
      </div>
      <small className="wide">
        Своя карта сохранится у этого героя и не будет обновляться с сайта.
      </small>
      <label className="wide">
        Тип
        <select
          value={draft.kind}
          onChange={(e) => set({ ...draft, kind: e.target.value })}
        >
          {Object.entries(kinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="wide">
        Название
        <input
          value={draft.title}
          onChange={(e) => set({ ...draft, title: e.target.value })}
        />
      </label>
      {draft.kind === 'domain-card' && (
        <>
          <label>
            Домен
            <input
              value={draft.domain}
              onChange={(e) => set({ ...draft, domain: e.target.value })}
            />
          </label>
          <label>
            Уровень
            <input
              type="number"
              min="1"
              max="10"
              value={draft.level}
              onChange={(e) => set({ ...draft, level: e.target.value })}
            />
          </label>
        </>
      )}
      <label className="wide">
        Подзаголовок
        <input
          value={draft.info}
          onChange={(e) => set({ ...draft, info: e.target.value })}
        />
      </label>
      <label className="wide">
        Описание
        <textarea
          rows={9}
          value={draft.body}
          onChange={(e) => set({ ...draft, body: e.target.value })}
        />
      </label>
    </form>
  );
}
