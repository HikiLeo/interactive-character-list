import { paintDefaults, type RegionStyle } from '../domain/RegionStyle';

const paints = [
  { key: 'areaFill', label: 'Заливка области' },
  { key: 'areaStroke', label: 'Обводка области' },
  { key: 'textFill', label: 'Заливка текста' },
  { key: 'textStroke', label: 'Обводка текста' },
] as const;

export function RegionStyleEditor({ style, onChange }: { style?: RegionStyle; onChange: (style?: RegionStyle) => void }) {
  return (
    <details className="region-style">
      <summary>Оформление</summary>
      {paints.map(({ key, label }) => {
        const setting = style?.[key];
        const { enabled, color } = paintDefaults[key];
        const visible = setting?.enabled ?? enabled;
        return (
          <div className="paint-row" key={key}>
            <label className="layer-option">
              <input
                type="checkbox"
                checked={visible}
                onChange={event => onChange({ ...style, [key]: { ...setting, enabled: event.currentTarget.checked } })}
              />
              {label}
            </label>
            <input
              type="color"
              aria-label={`Цвет: ${label.toLowerCase()}`}
              value={setting?.color ?? color}
              disabled={!visible}
              onChange={event => onChange({ ...style, [key]: { enabled: true, color: event.currentTarget.value } })}
            />
          </div>
        );
      })}
      <label>
        Непрозрачность заливки области
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round((style?.areaOpacity ?? 0.37) * 100)}
          disabled={style?.areaFill?.enabled === false}
          onChange={event => onChange({ ...style, areaOpacity: Number(event.currentTarget.value) / 100 })}
        />
      </label>
      {style && <button type="button" onClick={() => onChange(undefined)}>Сбросить оформление</button>}
    </details>
  );
}
