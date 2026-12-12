import type { SheetDocument } from './SheetDocument';
import { decodeRaster } from './decodeRaster';
import { parsePsd } from './PSDParser';

export async function importSheet(file: File): Promise<SheetDocument> {
  const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const psd = signature[0] === 56 && signature[1] === 66 && signature[2] === 80 && signature[3] === 83;
  if (psd) {
    return parsePsd(file.name, await file.arrayBuffer());
  }
  const png = signature.length === 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => byte === signature[index]);
  const jpeg = signature[0] === 255 && signature[1] === 216 && signature[2] === 255;
  if (!png && !jpeg) {
    throw new Error('Выберите изображение PNG, JPEG или PSD.');
  }

  try {
    const blob = file.slice(0, file.size, png ? 'image/png' : 'image/jpeg');
    const image = await decodeRaster(blob);
    return {
      name: file.name,
      width: image.naturalWidth,
      height: image.naturalHeight,
      artwork: { image, blob, x: 0, y: 0 },
    };
  } catch {
    throw new Error('Не удалось открыть изображение. Проверьте, что файл целый.');
  }
}
