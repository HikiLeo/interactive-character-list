import { ControlFields } from '../controls/ControlFields';
import type { Control, InteractiveObject } from '../domain/InteractiveObjectManager';
import { displayFormula, type FormulaResult } from '../domain/evaluateFormulas';
import type { LinkContext } from '../links/MarkdownText';

interface Props {
  objects: InteractiveObject[];
  selected: string | null;
  onActivate: (id: string) => void;
  onChange: (id: string, control: Control) => void;
  formulas: ReadonlyMap<string, FormulaResult>;
  links: LinkContext;
}

export function PlayerView({ objects, selected, onActivate, onChange, formulas, links }: Props) {
  const current = objects.find(object => object.id === selected);
  return (
    <aside className="sidebar" aria-label="Управление листом">
      {objects.length === 0 ? (
        <>
          <h2>Игровые поля</h2>
          <p>Добавьте области в редакторе, чтобы пользоваться листом в режиме игрока.</p>
        </>
      ) : (
        <details className="player-fields">
          <summary>Игровые поля ({objects.length})</summary>
          <ul className="contour-list player-list">
          {objects.map(({ id, name, control }) => {
            const toggle = control.type === 'toggle';
            const value = control.type === 'formula' ? displayFormula(formulas.get(id))
              : toggle ? (control.value ? 'Вкл.' : 'Выкл.') : control.type === 'text' ? control.label : String(control.value);
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={toggle ? control.value : selected === id}
                  onClick={() => onActivate(id)}
                >
                  <span>{name || 'Область без названия'}</span>
                  {value && <span className="player-value">{value}</span>}
                </button>
              </li>
            );
          })}
          </ul>
        </details>
      )}
      {current && current.control.type !== 'toggle' && (
        <section className="player-control control-fields" aria-label={current.name || 'Область без названия'}>
          <h2>{current.name || 'Область без названия'}</h2>
          <ControlFields
            key={current.id}
            control={current.control}
            formula={formulas.get(current.id)}
            links={links}
            onChange={control => onChange(current.id, control)}
          />
        </section>
      )}
    </aside>
  );
}
