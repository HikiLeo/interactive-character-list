import { readProjectMetadata } from './ProjectSchema';
import type { ProjectSnapshot } from './ProjectSnapshot';
import { attachmentTypes, checkAttachment, type Attachment } from '../links/Attachment';
import { embeddedValuesSchema } from '../links/embeddedValues';

const maxFileBytes = 128 * 1024 * 1024;
const layerTypes = ['image/png', 'image/jpeg'];

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Не удалось подготовить файл к экспорту.'));
    reader.readAsDataURL(blob);
  });
}

function fromDataUrl(value: unknown, types: readonly string[] = layerTypes): Blob {
  if (typeof value !== 'string') throw new Error('В файле проекта отсутствуют данные файла.');
  const prefix = /^data:([^;,]+);base64,/.exec(value);
  if (!prefix || !types.includes(prefix[1])) throw new Error('В файле проекта указан неподдерживаемый тип данных.');
  try {
    const binary = atob(value.slice(prefix[0].length));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: prefix[1] });
  } catch {
    throw new Error('Данные файла в проекте повреждены.');
  }
}

function readAttachments(value: unknown): Attachment[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error('Список вложений проекта повреждён.');
  const ids = new Set<string>();
  return value.map((entry: unknown) => {
    if (typeof entry !== 'object' || !entry || !('id' in entry) || typeof entry.id !== 'string'
      || !('name' in entry) || typeof entry.name !== 'string' || !('kind' in entry)
      || (entry.kind !== 'image' && entry.kind !== 'note' && entry.kind !== 'project')
      || !('data' in entry) || ids.has(entry.id)) {
      throw new Error('Список вложений проекта повреждён.');
    }
    ids.add(entry.id);
    return checkAttachment({
      id: entry.id, name: entry.name, kind: entry.kind,
      blob: fromDataUrl(entry.data, attachmentTypes[entry.kind]),
    });
  });
}

export async function exportProject({ metadata, assets }: ProjectSnapshot): Promise<Blob> {
  const [artwork, interactive, attachments] = await Promise.all([
    toDataUrl(assets.artwork),
    assets.interactive && toDataUrl(assets.interactive),
    Promise.all((assets.attachments ?? []).map(async ({ id, name, kind, blob }) =>
      ({ id, name, kind, data: await toDataUrl(blob) }))),
  ]);
  const file = new Blob([JSON.stringify({
    ...metadata,
    assets: { artwork, interactive, attachments, embeddedValues: assets.embeddedValues },
  })], { type: 'application/json' });
  if (file.size > maxFileBytes) throw new Error('Файл проекта превышает 128 МиБ.');
  return file;
}

export async function importProject(file: Blob): Promise<ProjectSnapshot> {
  if (file.size > maxFileBytes) throw new Error('Файл проекта превышает 128 МиБ.');
  let value: unknown;
  try {
    value = JSON.parse(await file.text());
  } catch {
    throw new Error('Не удалось прочитать файл проекта. Проверьте формат JSON.');
  }
  const metadata = { ...readProjectMetadata(value), id: crypto.randomUUID() };
  if (typeof value !== 'object' || !value || !('assets' in value)
    || typeof value.assets !== 'object' || !value.assets || !('artwork' in value.assets)) {
    throw new Error('В файле проекта отсутствуют данные изображения.');
  }
  const assets = value.assets;
  return {
    metadata,
    assets: {
      id: metadata.id,
      artwork: fromDataUrl(assets.artwork),
      interactive: 'interactive' in assets ? fromDataUrl(assets.interactive) : undefined,
      attachments: readAttachments('attachments' in assets ? assets.attachments : undefined),
      embeddedValues: embeddedValuesSchema.parse('embeddedValues' in assets ? assets.embeddedValues : []),
    },
  };
}
