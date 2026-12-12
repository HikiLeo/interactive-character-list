import type { RasterLayer } from '../import/SheetDocument';

export interface ContourCandidate {
  id: number;
  points: number[];
}

const alphaThreshold = 128;
const maxPixels = 4_000_000;
const maxCandidates = 2_000;
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
// Adjacent pixel offsets for an oriented edge, with the interior on its right.
const rightPixels = [[0, 0], [-1, 0], [-1, -1], [0, -1]] as const;
const leftPixels = [[0, -1], [0, 0], [-1, 0], [-1, -1]] as const;

export function detectContours(layer: RasterLayer): ContourCandidate[] {
  if (!(layer.image instanceof HTMLCanvasElement)) {
    throw new Error('Для распознавания нужен растровый слой Interactive.');
  }
  const { width, height } = layer.image;
  if (!width || !height || width * height > maxPixels) {
    throw new Error('Слой Interactive должен содержать не более 4 миллионов пикселей.');
  }
  const context = layer.image.getContext('2d');
  if (!context) throw new Error('Не удалось прочитать пиксели слоя Interactive.');
  return findClosedContours(context.getImageData(0, 0, width, height), layer.x, layer.y);
}

export function findClosedContours(image: ImageData, offsetX: number, offsetY: number): ContourCandidate[] {
  // A transparent border seeds the exterior even when strokes touch a cropped layer edge.
  const stride = image.width + 2;
  const state = new Uint8Array(stride * (image.height + 2));
  const queue = new Int32Array(state.length);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (image.data[(y * image.width + x) * 4 + 3] >= alphaThreshold) {
        state[(y + 1) * stride + x + 1] = 1;
      }
    }
  }

  function flood(seed: number, marker: number): number {
    let tail = 0;
    function enqueue(index: number) {
      if (state[index] !== 0) return;
      state[index] = marker;
      queue[tail++] = index;
    }
    enqueue(seed);
    for (let head = 0; head < tail; head++) {
      const index = queue[head];
      const column = index % stride;
      if (column > 0) enqueue(index - 1);
      if (column < stride - 1) enqueue(index + 1);
      enqueue(index - stride);
      enqueue(index + stride);
    }
    return tail;
  }

  flood(0, 2);
  const candidates: ContourCandidate[] = [];
  for (let seed = 0; seed < state.length; seed++) {
    if (state[seed] !== 0) continue;
    const area = flood(seed, 3);
    if (candidates.length === maxCandidates) {
      throw new Error('Найдено более 2000 контуров. Очистите слой Interactive от мелких деталей.');
    }
    const points = traceBoundary(state, stride, seed, offsetX - 1, offsetY - 1);
    candidates.push({ id: seed, points });
    for (let index = 0; index < area; index++) state[queue[index]] = 2;
  }
  return candidates;
}

function traceBoundary(
  state: Uint8Array, stride: number, seed: number, offsetX: number, offsetY: number,
): number[] {
  const startX = seed % stride;
  const startY = Math.floor(seed / stride);
  let x = startX;
  let y = startY;
  let direction = 0;
  const points = [x + offsetX, y + offsetY];

  function isInterior([dx, dy]: readonly [number, number]): boolean {
    return state[(y + dy) * stride + x + dx] === 3;
  }

  do {
    const [dx, dy] = directions[direction];
    x += dx;
    y += dy;
    let next = (direction + 1) % 4;
    while (!isInterior(rightPixels[next]) || isInterior(leftPixels[next])) {
      next = (next + 3) % 4;
    }
    if (next !== direction && (x !== startX || y !== startY || next !== 0)) {
      points.push(x + offsetX, y + offsetY);
    }
    direction = next;
  } while (x !== startX || y !== startY || direction !== 0);

  return points;
}
