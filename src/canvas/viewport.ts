export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Camera extends Point {
  scale: number;
}

export function fitArtwork(viewport: Size, artwork: Size): Camera {
  const scale = Math.min(
    Math.max(1, viewport.width - 64) / artwork.width,
    Math.max(1, viewport.height - 64) / artwork.height,
    1,
  );
  return {
    scale,
    x: (viewport.width - artwork.width * scale) / 2,
    y: (viewport.height - artwork.height * scale) / 2,
  };
}

export function zoomCamera(camera: Camera, anchor: Point, factor: number, fitScale: number): Camera {
  const scale = Math.min(8, Math.max(Math.min(fitScale, 0.05), camera.scale * factor));
  const ratio = scale / camera.scale;
  return {
    scale,
    x: anchor.x - (anchor.x - camera.x) * ratio,
    y: anchor.y - (anchor.y - camera.y) * ratio,
  };
}
