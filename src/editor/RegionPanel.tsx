import { canClosePolygon, type InteractiveObject } from '../domain/InteractiveObjectManager';

export function RegionPanel({ objects, selected, draft, onSelect, onStart, onFinish, onUndo, onCancel }: {
  objects: InteractiveObject[];
  selected: string | null;
  draft: number[] | null;
  onSelect: (id: string) => void;
  onStart: () => void;
  onFinish: () => void;
  onUndo: () => void;
  onCancel: () => void;
}) {
  return (
    <section className="contour-panel" aria-label="Интерактивные области">
      <h2>Области</h2>
      {draft ? (
        <>
          <p>Укажите вершины на листе и замкните область.</p>
          <div className="region-actions">
            <button type="button" disabled={!canClosePolygon(draft)} onClick={onFinish}>Завершить область</button>
            <button type="button" disabled={!draft.length} onClick={onUndo}>Убрать последнюю вершину</button>
            <button type="button" onClick={onCancel}>Отмена</button>
          </div>
        </>
      ) : (
        <button type="button" className="action-button" onClick={onStart}>Нарисовать область</button>
      )}
      {!!objects.length && (
        <ul className="contour-list">
          {objects.map(object => (
            <li key={object.id}>
              <button type="button" disabled={draft !== null} aria-pressed={selected === object.id} onClick={() => onSelect(object.id)}>
                {object.name || 'Область без названия'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
