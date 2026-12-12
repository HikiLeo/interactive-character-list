import { useLayoutEffect, useRef, useState } from 'react';
import { Group, Image, Layer, Line, Rect, Stage } from 'react-konva';
import type { ContourCandidate } from '../contours/ContourDetector';
import type { SheetDocument } from '../import/SheetDocument';
import { PlayerOverlay, type PlayerOverlayProps } from '../player/PlayerOverlay';
import { fitArtwork, zoomCamera, type Camera, type Point, type Size } from './viewport';
import { RegionOverlay, type RegionOverlayProps } from './RegionOverlay';

interface RendererProps {
  sheet: SheetDocument;
  showInteractive?: boolean;
  candidates?: ContourCandidate[];
  selectedContour?: number | null;
  onSelectContour?: (id: number) => void;
  regions?: RegionOverlayProps;
  onDrawPoint?: (point: Point) => void;
  player?: PlayerOverlayProps;
}

export function CharacterSheetRenderer({
  sheet, showInteractive, candidates, selectedContour, onSelectContour, regions, onDrawPoint, player,
}: RendererProps) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [camera, setCamera] = useState<Camera | null>(null);

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fit = fitArtwork(size, sheet);
  const view = camera ?? fit;
  const center = { x: size.width / 2, y: size.height / 2 };
  const zoom = (factor: number) => setCamera(current => zoomCamera(current ?? fit, center, factor, fit.scale));
  const drawing = !player && regions?.draft != null;

  return (
    <div className="viewer">
      <div className={drawing ? 'canvas drawing' : 'canvas'} ref={container} role="region" aria-label="Холст листа персонажа">
        {size.width > 0 && size.height > 0 && (
          <Stage
            width={size.width}
            height={size.height}
            onWheel={event => {
              event.evt.preventDefault();
              const pointer = event.target.getStage()?.getPointerPosition();
              if (!pointer || !event.evt.deltaY) return;
              const factor = event.evt.deltaY < 0 ? 1.12 : 1 / 1.12;
              setCamera(current => zoomCamera(current ?? fit, pointer, factor, fit.scale));
            }}
          >
            <Layer>
              <Group
                x={view.x}
                y={view.y}
                scaleX={view.scale}
                scaleY={view.scale}
                clipWidth={sheet.width}
                clipHeight={sheet.height}
                draggable={!drawing}
                onDragEnd={event => {
                  if (event.target !== event.currentTarget) return;
                  const position = event.target.position();
                  setCamera(current => ({ ...(current ?? fit), ...position }));
                }}
              >
                <Image image={sheet.artwork.image} x={sheet.artwork.x} y={sheet.artwork.y} />
                {showInteractive && sheet.interactive && (
                  <Image
                    image={sheet.interactive.image}
                    x={sheet.interactive.x}
                    y={sheet.interactive.y}
                  />
                )}
                {candidates?.map(candidate => (
                  <Line
                    key={candidate.id}
                    points={candidate.points}
                    closed
                    fill={candidate.id === selectedContour ? '#f5ae4d80' : '#1a9b8560'}
                    stroke={candidate.id === selectedContour ? '#9c450c' : '#145c52'}
                    strokeWidth={2}
                    strokeScaleEnabled={false}
                    listening={!drawing}
                    onClick={() => onSelectContour?.(candidate.id)}
                    onTap={() => onSelectContour?.(candidate.id)}
                  />
                ))}
                {player ? <PlayerOverlay {...player} /> : regions && <RegionOverlay {...regions} scale={view.scale} />}
                {drawing && (
                  <Rect
                    width={sheet.width}
                    height={sheet.height}
                    fill="transparent"
                    onClick={event => {
                      const point = event.currentTarget.getRelativePointerPosition();
                      if (point) onDrawPoint?.(point);
                    }}
                    onTap={event => {
                      const point = event.currentTarget.getRelativePointerPosition();
                      if (point) onDrawPoint?.(point);
                    }}
                  />
                )}
              </Group>
            </Layer>
          </Stage>
        )}
      </div>
      <div className="toolbar" aria-label="Масштабирование">
        <button type="button" aria-label="Уменьшить" onClick={() => zoom(1 / 1.25)}>−</button>
        <output aria-label="Масштаб">{(view.scale * 100).toLocaleString('ru', { maximumFractionDigits: 1 })}%</output>
        <button type="button" aria-label="Увеличить" onClick={() => zoom(1.25)}>+</button>
        <button type="button" className="fit" onClick={() => setCamera(null)}>Вписать</button>
      </div>
    </div>
  );
}
