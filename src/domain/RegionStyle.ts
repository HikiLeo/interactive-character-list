export interface PaintSetting {
  enabled: boolean;
  color?: string;
}

export interface RegionStyle {
  areaFill?: PaintSetting;
  areaStroke?: PaintSetting;
  textFill?: PaintSetting;
  textStroke?: PaintSetting;
  areaOpacity?: number;
}

export const paintDefaults = {
  areaFill: { enabled: true, color: '#e5eee7' },
  areaStroke: { enabled: true, color: '#596960' },
  textFill: { enabled: true, color: '#17392c' },
  textStroke: { enabled: false, color: '#f9faf7' },
};

export function paintColor(setting: PaintSetting | undefined, defaultColor?: string): string | undefined {
  return setting?.enabled === false ? undefined : setting?.color ?? defaultColor;
}

export function areaFillColor(style: RegionStyle | undefined, defaultColor: string): string {
  const fill = paintColor(style?.areaFill, defaultColor);
  if (!fill) return 'transparent';
  const opacity = style?.areaOpacity;
  if (opacity === undefined && !style?.areaFill?.color) return fill;
  const alpha = Math.round((opacity ?? 0.37) * 255).toString(16).padStart(2, '0');
  return fill.slice(0, 7) + alpha;
}
