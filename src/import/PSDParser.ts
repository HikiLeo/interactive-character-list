import { ColorMode, readPsd } from 'ag-psd';
import { extractSheetLayers } from './LayerExtractor';
import type { SheetDocument } from './SheetDocument';

const maxPixels = 32_000_000;

export function parsePsd(name: string, buffer: ArrayBuffer): SheetDocument {
  if (buffer.byteLength < 26) throw new Error('Заголовок PSD повреждён.');
  const header = new DataView(buffer);
  if (header.getUint16(4) !== 1 || header.getUint16(22) !== 8 || header.getUint16(24) !== ColorMode.RGB) {
    throw new Error('Поддерживается PSD в режиме RGB, 8 бит на канал.');
  }
  const height = header.getUint32(14);
  const width = header.getUint32(18);
  if (!width || !height || width * height > maxPixels) {
    throw new Error('Размер холста PSD должен быть от 1 до 32 миллионов пикселей.');
  }
  const options = { useImageData: true, skipThumbnail: true, totalMemoryLimit: 256 * 1024 * 1024 };
  let psd;
  try {
    psd = readPsd(buffer, { ...options, skipCompositeImageData: true });
  } catch {
    throw new Error('Не удалось прочитать слои PSD. Проверьте файл или откройте лист в PNG.');
  }
  return { name, width, height, ...extractSheetLayers(psd.children ?? []) };
}
