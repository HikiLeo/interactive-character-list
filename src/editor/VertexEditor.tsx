import { insertVertex, removeVertex, type InteractiveObject } from '../domain/InteractiveObjectManager';

export function VertexEditor({ object, vertex, onSelect, onChange }: {
  object: InteractiveObject;
  vertex: number | null;
  onSelect: (index: number | null) => void;
  onChange: (object: InteractiveObject) => void;
}) {
  const { points } = object.geometry;
  const inserted = vertex === null ? object : insertVertex(object, vertex);
  const removed = vertex === null ? object : removeVertex(object, vertex);
  return (
    <section className="vertex-editor" aria-label="Вершины области">
      <label>
        Вершина
        <select
          value={vertex ?? ''}
          onChange={event => {
            const value = event.currentTarget.value;
            onSelect(value === '' ? null : Number(value));
          }}
        >
          <option value="">Выберите вершину</option>
          {points.map((x, index) => index % 2 === 0 && (
            <option key={index} value={index}>{index / 2 + 1} ({x}, {points[index + 1]})</option>
          ))}
        </select>
      </label>
      <div className="region-actions">
        <button type="button" disabled={inserted === object} onClick={() => {
          if (vertex === null) return;
          onChange(inserted);
          onSelect(vertex + 2);
        }}>Добавить вершину после выбранной</button>
        <button type="button" disabled={removed === object} onClick={() => {
          if (vertex === null) return;
          onChange(removed);
          onSelect(Math.min(vertex, removed.geometry.points.length - 2));
        }}>Удалить вершину</button>
      </div>
    </section>
  );
}
