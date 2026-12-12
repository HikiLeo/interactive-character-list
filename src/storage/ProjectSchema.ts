import { z } from 'zod';
import { canClosePolygon } from '../domain/InteractiveObjectManager';
import { formulaLengthLimit } from '../domain/evaluateFormulas';
import { legacyTextLabel } from '../links/markdownLinks';

const numeric = z.object({
  type: z.enum(['number', 'counter']),
  value: z.number(),
  min: z.number().nullable(),
  max: z.number().nullable(),
}).refine(({ value, min, max }) => (min === null || min <= value) && (max === null || value <= max));

const polygon = z.array(z.int()).refine(points => points.length % 2 === 0 && canClosePolygon(points));
const paint = z.object({ enabled: z.boolean(), color: z.string().regex(/^#[0-9a-f]{6}$/i).optional() });
const objectSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  variable: z.string(),
  sourceContourId: z.int().nonnegative().optional(),
  geometry: z.object({ type: z.literal('polygon'), points: polygon }),
  style: z.object({
    areaFill: paint.optional(),
    areaStroke: paint.optional(),
    textFill: paint.optional(),
    textStroke: paint.optional(),
    areaOpacity: z.number().min(0).max(1).optional(),
  }).optional(),
  control: z.union([
    numeric,
    z.object({ type: z.literal('toggle'), value: z.boolean() }),
    z.object({ type: z.literal('text'), value: z.string(), label: z.string().default('') }),
    z.object({ type: z.literal('formula'), expression: z.string().max(formulaLengthLimit) }),
  ]),
});

const layer = z.object({
  x: z.int(),
  y: z.int(),
  width: z.int().positive(),
  height: z.int().positive(),
});

export const projectSchema = z.object({
  version: z.literal(6),
  id: z.string().min(1),
  updatedAt: z.int().nonnegative(),
  name: z.string().min(1),
  canvas: z.object({ width: z.int().positive(), height: z.int().positive() }),
  artwork: layer,
  interactive: layer.optional(),
  notice: z.string().optional(),
  objects: z.array(objectSchema).refine(objects => new Set(objects.map(object => object.id)).size === objects.length),
  settings: z.object({ showInteractive: z.boolean() }),
});

export type ProjectMetadata = z.infer<typeof projectSchema>;
export type LayerMetadata = z.infer<typeof layer>;

export function readProjectMetadata(value: unknown): ProjectMetadata {
  if (typeof value !== 'object' || value === null || !('version' in value)) {
    throw new Error('В файле отсутствует версия проекта.');
  }
  switch (value.version) {
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6: {
      const result = projectSchema.safeParse({ ...value, version: 6 });
      if (!result.success) throw new Error('Данные проекта повреждены или содержат недопустимые значения.');
      const project = result.data;
      if (value.version === 1 || value.version === 2 || value.version === 3) {
        project.objects = project.objects.map(object => object.control.type === 'text'
          ? { ...object, control: { ...object.control, label: legacyTextLabel(object.control.value) } }
          : object);
      }
      return project;
    }
    default:
      throw new Error('Эта версия файла проекта не поддерживается.');
  }
}
