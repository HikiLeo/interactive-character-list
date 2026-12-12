import type { InteractiveObject } from '../domain/InteractiveObjectManager';
import { decodeRaster } from '../import/decodeRaster';
import type { RasterLayer, SheetDocument } from '../import/SheetDocument';
import type { LayerMetadata, ProjectMetadata } from './ProjectSchema';
import { checkAttachment, type Attachment } from '../links/Attachment';
import { embeddedValuesSchema, type EmbeddedValue } from '../links/embeddedValues';

export interface ProjectState {
  id: string;
  sheet: SheetDocument;
  objects: InteractiveObject[];
  showInteractive: boolean;
  attachments: Attachment[];
  embeddedValues: EmbeddedValue[];
}

export interface ProjectAssets {
  id: string;
  artwork: Blob;
  interactive?: Blob;
  attachments?: Attachment[];
  embeddedValues?: EmbeddedValue[];
}

export interface ProjectSnapshot {
  metadata: ProjectMetadata;
  assets: ProjectAssets;
}

function layerMetadata({ image, x, y }: RasterLayer): LayerMetadata {
  if (image instanceof HTMLImageElement) {
    return { x, y, width: image.naturalWidth, height: image.naturalHeight };
  }
  return { x, y, width: image.width, height: image.height };
}

function encodeLayer(layer: RasterLayer): Promise<Blob> {
  if (layer.blob) return Promise.resolve(layer.blob);
  const { image } = layer;
  if (!(image instanceof HTMLCanvasElement)) {
    return Promise.reject(new Error('Для изображения отсутствуют данные файла.'));
  }
  return new Promise((resolve, reject) => {
    image.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Не удалось сохранить пиксели слоя.'));
    }, 'image/png');
  });
}

export async function captureProject({ id, sheet, objects, showInteractive, attachments, embeddedValues }: ProjectState): Promise<ProjectSnapshot> {
  const [artwork, interactive] = await Promise.all([
    encodeLayer(sheet.artwork),
    sheet.interactive && encodeLayer(sheet.interactive),
  ]);
  return {
    metadata: {
      version: 5,
      id,
      updatedAt: Date.now(),
      name: sheet.name,
      canvas: { width: sheet.width, height: sheet.height },
      artwork: layerMetadata(sheet.artwork),
      interactive: sheet.interactive && layerMetadata(sheet.interactive),
      notice: sheet.notice,
      objects,
      settings: { showInteractive },
    },
    assets: { id, artwork, interactive, attachments, embeddedValues },
  };
}

async function restoreLayer(layer: LayerMetadata, blob: Blob, useCanvas = false): Promise<RasterLayer> {
  if (!['image/png', 'image/jpeg'].includes(blob.type)) throw new Error('Формат растра проекта не поддерживается.');
  const image = await decodeRaster(blob).catch(() => {
    throw new Error('Не удалось декодировать изображение проекта.');
  });
  if (image.naturalWidth !== layer.width || image.naturalHeight !== layer.height) {
    throw new Error('Размер изображения не совпадает с данными проекта.');
  }
  const { x, y, width, height } = layer;
  if (!useCanvas) return { image, blob, x, y };

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Не удалось восстановить слой Interactive.');
  context.drawImage(image, 0, 0);
  return { image: canvas, blob, x, y };
}

export async function restoreProject({ metadata, assets }: ProjectSnapshot): Promise<ProjectState> {
  if (Boolean(metadata.interactive) !== Boolean(assets.interactive)) {
    throw new Error('В проекте отсутствуют данные одного из слоёв.');
  }
  const [artwork, interactive] = await Promise.all([
    restoreLayer(metadata.artwork, assets.artwork),
    metadata.interactive && assets.interactive && restoreLayer(metadata.interactive, assets.interactive, true),
  ]);
  return {
    id: metadata.id,
    sheet: { name: metadata.name, ...metadata.canvas, artwork, interactive, notice: metadata.notice },
    objects: metadata.objects,
    showInteractive: metadata.settings.showInteractive,
    attachments: assets.attachments?.map(checkAttachment) ?? [],
    embeddedValues: embeddedValuesSchema.parse(assets.embeddedValues ?? []),
  };
}
