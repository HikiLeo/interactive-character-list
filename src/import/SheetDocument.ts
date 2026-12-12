export interface RasterLayer {
  image: HTMLImageElement | HTMLCanvasElement;
  blob?: Blob;
  x: number;
  y: number;
}

export interface SheetDocument {
  name: string;
  width: number;
  height: number;
  artwork: RasterLayer;
  interactive?: RasterLayer;
  notice?: string;
}
