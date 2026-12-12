import type { Point, Size } from '../canvas/viewport';
import type { RegionStyle } from './RegionStyle';

export type ControlType = 'toggle' | 'counter' | 'text' | 'number' | 'formula';

export interface NumericControl {
  type: 'counter' | 'number';
  value: number;
  min: number | null;
  max: number | null;
}

export type Control =
  | { type: 'toggle'; value: boolean }
  | { type: 'text'; value: string; label: string }
  | { type: 'formula'; expression: string }
  | NumericControl;

export interface InteractiveObject {
  id: string;
  name: string;
  variable: string;
  geometry: { type: 'polygon'; points: number[] };
  control: Control;
  sourceContourId?: number;
  style?: RegionStyle;
}

export function createControl(type: ControlType): Control {
  switch (type) {
    case 'toggle': return { type, value: false };
    case 'text': return { type, value: '', label: '' };
    case 'counter': return { type, value: 0, min: 0, max: null };
    case 'number': return { type, value: 0, min: null, max: null };
    case 'formula': return { type, expression: '' };
  }
}

export function setNumericValue(control: NumericControl, value: number): NumericControl {
  if (!Number.isFinite(value)) return control;
  return { ...control, value: Math.min(control.max ?? Infinity, Math.max(control.min ?? -Infinity, value)) };
}

export function setNumericLimit(control: NumericControl, key: 'min' | 'max', limit: number | null): NumericControl {
  if (limit !== null && (!Number.isFinite(limit)
    || (key === 'min' && control.max !== null && limit > control.max)
    || (key === 'max' && control.min !== null && limit < control.min))) {
    return control;
  }
  return setNumericValue({ ...control, [key]: limit }, control.value);
}

export function canClosePolygon(points: number[]): boolean {
  if (points.length < 6) return false;
  let twiceArea = 0;
  for (let index = 0; index < points.length; index += 2) {
    const next = (index + 2) % points.length;
    twiceArea += points[index] * points[next + 1] - points[next] * points[index + 1];
  }
  return Math.abs(twiceArea) >= 1;
}

export function createObject(points: number[], name: string, sourceContourId?: number): InteractiveObject {
  return {
    id: crypto.randomUUID(),
    name,
    variable: '',
    geometry: { type: 'polygon', points: [...points] },
    control: createControl('toggle'),
    sourceContourId,
  };
}

export function moveVertex(object: InteractiveObject, index: number, point: Point, canvas: Size): InteractiveObject {
  const points = [...object.geometry.points];
  points[index] = Math.max(0, Math.min(canvas.width, Math.round(point.x)));
  points[index + 1] = Math.max(0, Math.min(canvas.height, Math.round(point.y)));
  if (!canClosePolygon(points)) return object;
  return { ...object, geometry: { ...object.geometry, points } };
}

export function insertVertex(object: InteractiveObject, index: number): InteractiveObject {
  const { points } = object.geometry;
  const next = (index + 2) % points.length;
  const x = Math.round((points[index] + points[next]) / 2);
  const y = Math.round((points[index + 1] + points[next + 1]) / 2);
  if (points.some((value, position) => position % 2 === 0 && value === x && points[position + 1] === y)) {
    return object;
  }
  const updated = [...points.slice(0, index + 2), x, y, ...points.slice(index + 2)];
  if (!canClosePolygon(updated)) return object;
  return { ...object, geometry: { ...object.geometry, points: updated } };
}

export function removeVertex(object: InteractiveObject, index: number): InteractiveObject {
  const { points } = object.geometry;
  const updated = [...points.slice(0, index), ...points.slice(index + 2)];
  if (!canClosePolygon(updated)) return object;
  return { ...object, geometry: { ...object.geometry, points: updated } };
}
