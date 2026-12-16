/** Provides format time12 hour, format time12 hour short, and format hour minute12 hour for time format. */

import { resolveLocale } from '../../localization/resolveLocale';

const formats = {
  date: { year: 'numeric', month: 'short', day: 'numeric' },
  compactDate: { year: '2-digit', month: 'numeric', day: 'numeric' },
  time: { hour: 'numeric', minute: '2-digit' },
  timeSeconds: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
  clock: { hour: 'numeric' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;
type Format = keyof typeof formats;

const formatterCache = Symbol('dateFormatters');
type FormatterWindow = Window & { [formatterCache]?: Map<string, Intl.DateTimeFormat> };

function formatter(locale: string, format: Format): Intl.DateTimeFormat {
  const resolved = resolveLocale(locale).locale;
  if (typeof window === 'undefined') return new Intl.DateTimeFormat(resolved, formats[format]);
  const owner: FormatterWindow = window;
  let cache = owner[formatterCache];
  if (!cache) {
    cache = new Map();
    owner[formatterCache] = cache;
    const reset = () => {
      delete owner[formatterCache];
      owner.removeEventListener('focus', reset);
      owner.removeEventListener('languagechange', reset);
    };
    owner.addEventListener('focus', reset);
    owner.addEventListener('languagechange', reset);
  }
  const key = resolved + ':' + format;
  const cached = cache.get(key);
  if (cached) return cached;
  const value = new Intl.DateTimeFormat(resolved, formats[format]);
  const oldest = cache.keys().next();
  if (cache.size >= 32 && !oldest.done) cache.delete(oldest.value);
  cache.set(key, value);
  return value;
}

function formatDate(date: Date, format: Format, locale: string): string {
  return Number.isNaN(date.getTime()) ? date.toString() : formatter(locale, format).format(date);
}

/**
 * Format time using the user's locale and local timezone.
 * The browser decides 12h vs 24h based on locale preferences.
 */
export function formatTime12Hour(date: Date, locale = 'en'): string {
  return formatDate(date, 'timeSeconds', locale);
}

export function formatTime12HourShort(date: Date, locale = 'en'): string {
  return formatDate(date, 'time', locale);
}

export function formatHourMinute12Hour(hour: number, minute: number, locale = 'en'): string {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return formatDate(date, 'time', locale);
}

export type TemporalInput = Date | string | number | null | undefined;

/** Parse ISO/epoch values without treating a date-only value as UTC midnight. */
export function parseNeutralDateTime(value: TemporalInput): Date | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  if (typeof value === 'number') {
    const date = new Date(value < 1_000_000_000_000 ? value * 1000 : value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const input = value.trim();
  const local = input.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (local) {
    const date = new Date(
      Number(local[1]), Number(local[2]) - 1, Number(local[3]),
      Number(local[4] ?? 0), Number(local[5] ?? 0), Number(local[6] ?? 0),
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatUserDate(value: TemporalInput, compact = false, locale = 'en'): string {
  const date = parseNeutralDateTime(value);
  if (!date) return value == null ? '—' : String(value);
  return formatDate(date, compact ? 'compactDate' : 'date', locale);
}

export function formatUserTime(value: TemporalInput, includeSeconds = false, locale = 'en'): string {
  const date = parseNeutralDateTime(value);
  if (!date) return value == null ? '—' : String(value);
  return formatDate(date, includeSeconds ? 'timeSeconds' : 'time', locale);
}

export function formatUserDateTime(value: TemporalInput, compact = false, includeSeconds = false, locale = 'en'): string {
  const date = parseNeutralDateTime(value);
  if (!date) return value == null ? '—' : String(value);
  const dateText = formatDate(date, compact ? 'compactDate' : 'date', locale);
  const timeText = formatDate(date, includeSeconds ? 'timeSeconds' : 'time', locale);
  return `${dateText} ${timeText}`;
}

export function usesTwelveHourClock(locale = 'en'): boolean {
  return formatter(locale, 'clock').resolvedOptions().hour12 ?? false;
}

/** Neutral wall-clock representation used by date/time controls; presentation remains locale-specific. */
export function toNeutralLocalDateTime(date: Date, kind: 'date' | 'time' | 'datetime'): string {
  const datePart = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const timePart = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return kind === 'date' ? datePart : kind === 'time' ? timePart : `${datePart}T${timePart}`;
}
