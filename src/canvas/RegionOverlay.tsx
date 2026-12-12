import { Circle, Line } from 'react-konva';
import type { InteractiveObject } from '../domain/InteractiveObjectManager';
import { areaFillColor, paintColor } from '../domain/RegionStyle';
import type { Point } from './viewport';

export interface RegionOverlayProps {
  objects: InteractiveObject[];
  selected: string | null;
  draft: number[] | null;
  onSelect: (id: string) => void;
  onVertexMove: (id: string, index: number, point: Point) => void;
  selectedVertex: number | null;
  onSelectVertex: (index: number) => void;
}

export function RegionOverlay({
  objects, selected, draft, onSelect, onVertexMove, selectedVertex, onSelectVertex, scale,
}: RegionOverlayProps & { scale: number }) {
  const selection = objects.find(object => object.id === selected);
  const vertices = selection?.geometry.points ?? draft ?? [];
  const next = selectedVertex === null ? 0 : (selectedVertex + 2) % vertices.length;

  return (
    <>
      {objects.map(object => (
        <Line
          key={object.id}
          points={object.geometry.points}
          closed
          fill={areaFillColor(object.style, object.id === selected ? '#f5ae4d80' : '#5573c552')}
          stroke={paintColor(object.style?.areaStroke, object.id === selected ? '#9c450c' : '#385695')}
          strokeWidth={2}
          strokeScaleEnabled={false}
          listening={draft === null}
          onClick={() => onSelect(object.id)}
          onTap={() => onSelect(object.id)}
        />
      ))}
      {draft && <Line points={draft} listening={false} stroke="#385695" strokeWidth={2} strokeScaleEnabled={false} />}
      {selection && selectedVertex !== null && (
        <Line
          points={[vertices[selectedVertex], vertices[selectedVertex + 1], vertices[next], vertices[next + 1]]}
          stroke="#385695"
          strokeWidth={3}
          strokeScaleEnabled={false}
          listening={false}
        />
      )}
      {vertices.map((x, index) => {
        if (index % 2 !== 0) return null;
        const y = vertices[index + 1];
        return (
          <Circle
            key={index}
            x={x}
            y={y}
            radius={(selection && selectedVertex === index ? 6 : 4) / scale}
            fill={selection && selectedVertex === index ? '#385695' : '#fff'}
            stroke="#385695"
            strokeWidth={2}
            strokeScaleEnabled={false}
            listening={Boolean(selection)}
            draggable={Boolean(selection)}
            onClick={() => onSelectVertex(index)}
            onTap={() => onSelectVertex(index)}
            onDragEnd={event => {
              if (!selection) return;
              event.cancelBubble = true;
              const next = event.target.position();
              event.target.position({ x, y });
              onSelectVertex(index);
              onVertexMove(selection.id, index, next);
            }}
          />
        );
      })}
    </>
  );
}
