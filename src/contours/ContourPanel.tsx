import type { ContourCandidate } from './ContourDetector';

export interface ContourPreview {
  candidates: ContourCandidate[];
  selected: number | null;
}

interface Props {
  preview: ContourPreview | null;
  onDetect: () => void;
  onSelect: (id: number) => void;
  onCreateRegion: () => void;
}

export function ContourPanel({ preview, onDetect, onSelect, onCreateRegion }: Props) {
  return (
    <section className="contour-panel" aria-label="Контуры">
      <button type="button" className="action-button" onClick={onDetect}>
        {preview ? 'Повторить поиск' : 'Найти контуры'}
      </button>
      {preview && <p role="status">Найдено контуров: {preview.candidates.length}</p>}
      {!!preview?.candidates.length && (
        <ul className="contour-list">
          {preview.candidates.map((candidate, index) => (
            <li key={candidate.id}>
              <button
                type="button"
                aria-pressed={candidate.id === preview.selected}
                onClick={() => onSelect(candidate.id)}
              >
                Контур {index + 1}
              </button>
            </li>
          ))}
        </ul>
      )}
      {preview?.selected != null && (
        <button type="button" className="action-button" onClick={onCreateRegion}>Создать область из контура</button>
      )}
    </section>
  );
}
