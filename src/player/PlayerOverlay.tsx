import { Group, Line, Text } from 'react-konva';
import type { InteractiveObject } from '../domain/InteractiveObjectManager';
import { displayFormula, type FormulaResult } from '../domain/evaluateFormulas';
import { areaFillColor, paintColor, paintDefaults } from '../domain/RegionStyle';

export interface PlayerOverlayProps {
  objects: InteractiveObject[];
  selected: string | null;
  onActivate: (id: string) => void;
  formulas: ReadonlyMap<string, FormulaResult>;
}

function bounds(points: number[]) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (let index = 0; index < points.length; index += 2) {
    left = Math.min(left, points[index]);
    right = Math.max(right, points[index]);
    top = Math.min(top, points[index + 1]);
    bottom = Math.max(bottom, points[index + 1]);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function PlayerOverlay({ objects, selected, onActivate, formulas }: PlayerOverlayProps) {
  return (
    <>
      {objects.map(({ id, geometry, control, style }) => {
        const toggle = control.type === 'toggle';
        const active = toggle ? control.value : selected === id;
        const box = bounds(geometry.points);
        const value = control.type === 'formula' ? displayFormula(formulas.get(id))
          : toggle ? (control.value ? '✓' : '') : control.type === 'text' ? control.label : String(control.value);
        const textFill = paintColor(style?.textFill, paintDefaults.textFill.color);
        const textStroke = style?.textStroke?.enabled ? paintColor(style.textStroke, paintDefaults.textStroke.color) : undefined;
        return (
          <Group key={id}>
            <Line
              points={geometry.points}
              closed
              fill={areaFillColor(style, active ? '#c7f1cfb8' : '#e5eee75e')}
              stroke={paintColor(style?.areaStroke, active ? '#226342' : '#596960')}
              strokeWidth={active ? 2 : 1}
              strokeScaleEnabled={false}
              onClick={() => onActivate(id)}
              onTap={() => onActivate(id)}
            />
            {value && (textFill || textStroke) && (
              <Text
                {...box}
                text={value}
                align="center"
                verticalAlign="middle"
                fontSize={Math.min(32, box.height / 2, box.width / 2)}
                fill={textFill}
                fillEnabled={Boolean(textFill)}
                stroke={textStroke}
                strokeWidth={textStroke ? 2 : 0}
                fillAfterStrokeEnabled
                fontStyle="bold"
                wrap="none"
                ellipsis
                listening={false}
              />
            )}
          </Group>
        );
      })}
    </>
  );
}
