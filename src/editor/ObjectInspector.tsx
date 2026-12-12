import { ControlFields } from '../controls/ControlFields';
import { createControl, type ControlType, type InteractiveObject } from '../domain/InteractiveObjectManager';
import { VertexEditor } from './VertexEditor';
import { RegionStyleEditor } from './RegionStyleEditor';
import type { FormulaResult } from '../domain/evaluateFormulas';
import type { Attachment } from '../links/Attachment';
import type { LinkContext } from '../links/MarkdownText';

export function ObjectInspector({ object, vertex, onSelectVertex, onChange, onDelete, formula, links, onAttach }: {
  object: InteractiveObject;
  vertex: number | null;
  onSelectVertex: (index: number | null) => void;
  onChange: (object: InteractiveObject) => void;
  onDelete: () => void;
  formula?: FormulaResult;
  links: LinkContext;
  onAttach: (attachment: Attachment) => void;
}) {
  const { control } = object;
  return (
    <aside className="inspector control-fields" aria-label="Настройки области">
      <h2>Настройки области</h2>
      <label>
        Название
        <input value={object.name} onChange={event => onChange({ ...object, name: event.target.value })} />
      </label>
      <label>
        Переменная
        <input value={object.variable} onChange={event => onChange({ ...object, variable: event.target.value })} />
      </label>
      <label>
        Тип
        <select value={control.type} onChange={event => onChange({ ...object, control: createControl(event.target.value as ControlType) })}>
          <option value="toggle">Переключатель</option>
          <option value="counter">Счётчик</option>
          <option value="text">Текст</option>
          <option value="number">Число</option>
          <option value="formula">Формула</option>
        </select>
      </label>
      <ControlFields
        key={control.type}
        control={control}
        formula={formula}
        editLimits
        links={links}
        onAttach={onAttach}
        onChange={next => onChange({ ...object, control: next })}
      />
      <p>Перетаскивайте вершины, чтобы изменить форму области.</p>
      <RegionStyleEditor style={object.style} onChange={style => onChange({ ...object, style })} />
      <VertexEditor object={object} vertex={vertex} onSelect={onSelectVertex} onChange={onChange} />
      <button type="button" className="delete-button" onClick={onDelete}>Удалить область</button>
    </aside>
  );
}
