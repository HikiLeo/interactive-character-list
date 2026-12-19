import { createContext, useContext } from 'react';
import { signed, type calculate } from './rules';
type Result = ReturnType<typeof calculate>;
export const Totals = createContext<Result>({ values: {}, lines: [] });

export function Changes({ id }: { id: string }) {
  const { lines, values } = useContext(Totals);
  const changes = lines.filter((l) => l.id === id);
  if (!changes.length) return null;
  return (
    <div className="changes" role="status">
      {changes.map(({ target, value }, i) => (
        <small key={i}>
          {target} {signed(value)} · итого <strong>{values[target]}</strong>
        </small>
      ))}
    </div>
  );
}

export function StatField({
  name,
  base,
  armor,
  onChange,
}: {
  name: string;
  base: string;
  armor?: string;
  onChange: (s: string) => void;
}) {
  const { lines, values } = useContext(Totals);
  const changes = lines.filter((l) => l.target === name);
  return (
    <div className="stat-field">
      <div>
        {name}{' '}
        <output aria-label={name + ' итог'}>{values[name] || '0'}</output>
      </div>
      {armor !== undefined ? (
        <small>Доспех и уровень · {armor}</small>
      ) : (
        <label>
          База
          <input
            type="number"
            aria-label={name}
            value={base}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      )}
      {changes.map((l, i) => (
        <small key={i}>
          {signed(l.value)} · {l.source}
        </small>
      ))}
    </div>
  );
}
