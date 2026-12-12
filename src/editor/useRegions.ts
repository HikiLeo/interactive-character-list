import { useState } from 'react';
import type { Point, Size } from '../canvas/viewport';
import { canClosePolygon, createObject, moveVertex, type Control, type InteractiveObject } from '../domain/InteractiveObjectManager';

export function useRegions() {
  const [objects, setObjects] = useState<InteractiveObject[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [vertex, selectVertex] = useState<number | null>(null);
  const [draft, setDraft] = useState<number[] | null>(null);

  function select(id: string | null) {
    setSelected(id);
    selectVertex(null);
  }

  function add(points: number[], sourceContourId?: number) {
    const object = createObject(points, `Область ${objects.length + 1}`, sourceContourId);
    setObjects(current => [...current, object]);
    select(object.id);
  }

  function addPoint(point: Point) {
    setDraft(current => {
      if (!current) return current;
      const x = Math.round(point.x);
      const y = Math.round(point.y);
      if (current.some((value, index) => index % 2 === 0 && value === x && current[index + 1] === y)) {
        return current;
      }
      return [...current, x, y];
    });
  }

  return {
    objects,
    selected,
    draft,
    select,
    vertex,
    selectVertex,
    add,
    addPoint,
    start() { select(null); setDraft([]); },
    undo() { setDraft(current => current?.slice(0, -2) ?? null); },
    cancel() { setDraft(null); },
    finish() {
      if (draft && canClosePolygon(draft)) {
        add(draft);
        setDraft(null);
      }
    },
    update(object: InteractiveObject) {
      setObjects(current => current.map(item => item.id === object.id ? object : item));
    },
    updateControl(id: string, change: (control: Control) => Control) {
      setObjects(current => current.map(item => item.id === id ? { ...item, control: change(item.control) } : item));
    },
    move(id: string, index: number, point: Point, canvas: Size) {
      setObjects(current => current.map(item => item.id === id ? moveVertex(item, index, point, canvas) : item));
    },
    remove(id: string) {
      setObjects(current => current.filter(item => item.id !== id));
      if (selected === id) select(null);
    },
    reset(initial: InteractiveObject[] = []) { setObjects(initial); select(null); setDraft(null); },
  };
}
