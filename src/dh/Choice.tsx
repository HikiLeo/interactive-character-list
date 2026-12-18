export const levels = Array.from({ length: 10 }, (_, i) => String(i + 1));
export function Choice({
  value,
  options,
  onChange,
  label,
  empty = '—',
}: {
  value: string;
  options: string[];
  onChange: (s: string) => void;
  label: string;
  empty?: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {empty && <option value="">{empty}</option>}
      {[...new Set([...options, value])].filter(Boolean).map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
