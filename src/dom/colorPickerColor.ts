/** Parses color input and converts it between the formats used by the picker. */

export interface HsvColor {
  h: number;
  s: number;
  v: number;
}
export type ColorInputFormat = 'hex' | 'rgb' | 'hsl' | 'hsv';

type Rgb = [number, number, number];
interface Color {
  rgb: Rgb;
  alpha: number;
}
const fallback: Color = { rgb: [72, 136, 233], alpha: 1 };
const formats = { rgb: 'rgb', rgba: 'rgb', hsl: 'hsl', hsla: 'hsl', hsv: 'hsv' } as const;

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function byte(value: number) {
  return Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0');
}

export function withColorAlpha(hex: string, alpha: number) {
  const opacity = byte(alpha * 255);
  return hex.slice(0, 7) + (opacity === 'ff' ? '' : opacity);
}

function toHex({ rgb, alpha }: Color, allowAlpha: boolean) {
  const hex = '#' + rgb.map(byte).join('');
  return allowAlpha ? withColorAlpha(hex, alpha) : hex;
}

function parseHex(value: string): Color | undefined {
  if (!/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return;
  const digits = value.slice(1);
  const parts = digits.length <= 4 ? [...digits].map(part => part + part) : digits.match(/../g)!;
  const [r, g, b, a = 255] = parts.map(part => parseInt(part, 16));
  return { rgb: [r, g, b], alpha: a / 255 };
}

function unit(value: string, max: number, percentageOnly = false) {
  if (!/^\d*\.?\d+%?$/.test(value) || (percentageOnly && !value.endsWith('%'))) return NaN;
  const number = value.endsWith('%') ? parseFloat(value) * max / 100 : Number(value);
  return number <= max ? number : NaN;
}

function hueDegrees(value: string) {
  const match = /^([+-]?\d*\.?\d+)(deg|grad|rad|turn)?$/i.exec(value);
  if (!match) return NaN;
  const factor = { deg: 1, grad: .9, rad: 180 / Math.PI, turn: 360 };
  const degrees = Number(match[1]) * factor[(match[2]?.toLowerCase() ?? 'deg') as keyof typeof factor];
  return (degrees % 360 + 360) % 360;
}

function fromChroma(hue: number, chroma: number, minimum: number): Rgb {
  const mix = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
  const sectors: Rgb[] = [
    [chroma, mix, 0], [mix, chroma, 0], [0, chroma, mix],
    [0, mix, chroma], [mix, 0, chroma], [chroma, 0, mix],
  ];
  const [r, g, b] = sectors[Math.floor(hue / 60)];
  return [(r + minimum) * 255, (g + minimum) * 255, (b + minimum) * 255];
}

function fromHsv({ h, s, v }: HsvColor): Rgb {
  const chroma = s * v;
  return fromChroma(h, chroma, v - chroma);
}

function toHsv([r, g, b]: Rgb): HsvColor {
  const red = r / 255, green = g / 255, blue = b / 255;
  const max = Math.max(red, green, blue), min = Math.min(red, green, blue);
  const delta = max - min;
  let h = 0;
  if (delta) {
    if (max === red) h = 60 * ((green - blue) / delta);
    else if (max === green) h = 60 * ((blue - red) / delta + 2);
    else h = 60 * ((red - green) / delta + 4);
  }
  return { h: (h + 360) % 360, s: max ? delta / max : 0, v: max };
}

function parseFunction(value: string, expected?: ColorInputFormat): Color | undefined {
  const match = /^(rgb|rgba|hsl|hsla|hsv)\(([^()]*)\)$/i.exec(value);
  if (!match) return;
  const format = formats[match[1].toLowerCase() as keyof typeof formats];
  if (expected && format !== expected) return;
  const body = match[2].trim();
  let channels: string[], opacity: string | undefined;
  if (body.includes(',')) {
    channels = body.split(',').map(part => part.trim());
    if (channels.length === 4) opacity = channels.pop();
  } else {
    const parts = body.split('/');
    if (parts.length > 2) return;
    channels = parts[0].trim().split(/\s+/);
    opacity = parts[1]?.trim();
  }
  if (channels.length !== 3) return;
  const alpha = opacity === undefined ? 1 : unit(opacity, 1);
  if (!Number.isFinite(alpha)) return;
  if (format === 'rgb') {
    const rgb = channels.map(part => unit(part, 255)) as Rgb;
    return rgb.every(Number.isFinite) ? { rgb, alpha } : undefined;
  }
  const h = hueDegrees(channels[0]), s = unit(channels[1], 1, true), level = unit(channels[2], 1, true);
  if (![h, s, level].every(Number.isFinite)) return;
  if (format === 'hsv') return { rgb: fromHsv({ h, s, v: level }), alpha };
  const chroma = (1 - Math.abs(2 * level - 1)) * s;
  return { rgb: fromChroma(h, chroma, level - chroma / 2), alpha };
}

export function normalizeColorInput(value: string, format: ColorInputFormat = 'hex', allowAlpha = false) {
  const draft = value.trim();
  const color = format === 'hex'
    ? parseHex(draft.startsWith('#') ? draft : '#' + draft)
    : parseFunction(draft, format);
  return color ? toHex(color, allowAlpha) : undefined;
}

export function resolveColor(value: string, allowAlpha = false, anchor?: HTMLElement) {
  let candidate = value.trim();
  const variable = candidate.match(/^var\(\s*(--[^,\s)]+)(?:\s*,\s*(.+))?\)$/);
  if (variable) {
    const computed = anchor?.ownerDocument.defaultView?.getComputedStyle(anchor);
    candidate = computed?.getPropertyValue(variable[1]).trim() || variable[2]?.trim() || '';
  }
  const color = candidate.toLowerCase() === 'transparent'
    ? { rgb: [0, 0, 0] as Rgb, alpha: 0 } : parseHex(candidate) ?? parseFunction(candidate);
  return toHex(color ?? fallback, allowAlpha);
}

export function hexToHsv(hex: string): HsvColor {
  return toHsv((parseHex(hex) ?? fallback).rgb);
}

export function hsvToHex(hsv: HsvColor) {
  return toHex({ rgb: fromHsv(hsv), alpha: 1 }, false);
}

export function colorAlpha(hex: string) {
  return parseHex(hex)?.alpha ?? 1;
}

export function formatColorInput(hex: string, format: ColorInputFormat = 'hex') {
  if (format === 'hex') return hex;
  const { rgb, alpha } = parseHex(hex) ?? fallback;
  const precision = (value: number) => Number(value.toFixed(2));
  const suffix = alpha < 1 ? ' / ' + precision(alpha * 100) + '%' : '';
  if (format === 'rgb') return suffix ? 'rgb(' + rgb.join(' ') + suffix + ')' : 'rgb(' + rgb.join(', ') + ')';
  const { h, s, v } = toHsv(rgb);
  const lightness = v * (1 - s / 2);
  const saturation = lightness > 0 && lightness < 1 ? (v - lightness) / Math.min(lightness, 1 - lightness) : 0;
  return format + '(' + precision(h) + ' ' + precision((format === 'hsl' ? saturation : s) * 100) + '% '
    + precision((format === 'hsl' ? lightness : v) * 100) + '%' + suffix + ')';
}
