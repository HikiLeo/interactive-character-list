import { z } from 'zod';
import { setNumericValue, type Control, type InteractiveObject } from '../domain/InteractiveObjectManager';

export const embeddedValuesSchema = z.array(z.object({
  path: z.array(z.string().min(1)),
  objectId: z.string().min(1),
  value: z.union([z.number(), z.string(), z.boolean()]),
  changedAt: z.number().nonnegative(),
}));

export type EmbeddedValue = z.infer<typeof embeddedValuesSchema>[number];

export function getPlayerValue(control: Control): EmbeddedValue['value'] | undefined {
  if (control.type === 'formula') return undefined;
  return control.type === 'text' ? control.label : control.value;
}

export function mergeEmbeddedValues(base: EmbeddedValue[], updates: EmbeddedValue[]): EmbeddedValue[] {
  const keyed = new Map<string, EmbeddedValue>();
  for (const entry of [...base, ...updates]) {
    const key = JSON.stringify([entry.path, entry.objectId]);
    if ((keyed.get(key)?.changedAt ?? -1) <= entry.changedAt) keyed.set(key, entry);
  }
  return [...keyed.values()];
}

export function valuesInProject(values: EmbeddedValue[], path: string[]): EmbeddedValue[] {
  return values
    .filter(entry => path.every((id, index) => entry.path[index] === id))
    .map(entry => ({ ...entry, path: entry.path.slice(path.length) }));
}

export function applyEmbeddedValues(objects: InteractiveObject[], values: EmbeddedValue[]): InteractiveObject[] {
  const direct = new Map(values.filter(entry => entry.path.length === 0).map(entry => [entry.objectId, entry.value]));
  return objects.map(object => {
    const value = direct.get(object.id);
    const { control } = object;
    if ((control.type === 'counter' || control.type === 'number') && typeof value === 'number') {
      return { ...object, control: setNumericValue(control, value) };
    }
    if (control.type === 'toggle' && typeof value === 'boolean') return { ...object, control: { ...control, value } };
    if (control.type === 'text' && typeof value === 'string') return { ...object, control: { ...control, label: value } };
    return object;
  });
}
