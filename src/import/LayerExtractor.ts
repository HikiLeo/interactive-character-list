import type { Layer } from 'ag-psd';
import type { RasterLayer, SheetDocument } from './SheetDocument';

function flattenLayers(layers: Layer[]): Layer[] {
  return layers.flatMap(layer => [layer, ...flattenLayers(layer.children ?? [])]);
}

function layerName(layer: Layer): string {
  return layer.name?.trim().toLowerCase() ?? '';
}

function findNamed(layers: Layer[], name: string): Layer | undefined {
  const matches = layers.filter(layer => layerName(layer) === name.toLowerCase());
  if (matches.length > 1) throw new Error(`В PSD несколько слоёв «${name}». Оставьте один.`);
  return matches[0];
}

function rasterize(layer: Layer): RasterLayer {
  const pixels = layer.imageData;
  if (!pixels?.width || !pixels.height || !(pixels.data instanceof Uint8ClampedArray) || layer.children) {
    throw new Error(`Слой «${layer.name}» должен быть растровым. Сведите его в исходном редакторе.`);
  }
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Браузер не смог создать холст для слоя PSD.');
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height), 0, 0);
  return { image: canvas, x: layer.left ?? 0, y: layer.top ?? 0 };
}

export function extractSheetLayers(layers: Layer[]): Pick<SheetDocument, 'artwork' | 'interactive' | 'notice'> {
  const all = flattenLayers(layers);
  const interactive = findNamed(all, 'Interactive');
  const namedArtwork = findNamed(all, 'Artwork');
  const background = layers.length === (interactive ? 2 : 1) && (!interactive || layers.includes(interactive))
    ? findNamed(layers, 'Background')
    : undefined;
  const artwork = namedArtwork ?? background;
  if (!artwork) {
    throw new Error('Сведите художественные слои PSD в растровый слой «Artwork» или откройте лист в PNG.');
  }

  const notices: string[] = [];
  if (!namedArtwork) notices.push('В качестве изображения используется слой «Background».');
  if (!interactive) notices.push('В PSD отсутствует слой «Interactive».');

  return {
    artwork: rasterize(artwork),
    interactive: interactive && rasterize(interactive),
    notice: notices.join(' '),
  };
}
