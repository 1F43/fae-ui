/** Defines values fields for start, end, and single. */

import type { Translator } from '../../localization/locale';
import {
  formatUserDate,
  formatUserDateTime,
  formatUserTime,
  parseNeutralDateTime,
} from '../../utils/formatting/timeFormat';

export type TemporalPickerMode = 'single' | 'multiple' | 'range';
export type TemporalPickerKind = 'date' | 'time' | 'datetime';
export type TemporalClockFormat = 'locale' | '12-hour' | '24-hour';
export interface TemporalRange {
  start?: string;
  end?: string;
}

export type TemporalValue<M extends TemporalPickerMode = TemporalPickerMode> = {
  single: string;
  multiple: string[];
  range: TemporalRange;
}[M];

export interface TemporalPickerSettings<M extends TemporalPickerMode = TemporalPickerMode> {
  locale?: string;
  t?: Translator;
  kind: TemporalPickerKind;
  mode?: M;
  value?: Readonly<TemporalValue<M>>;
  onChange(value: TemporalValue<M>): void;
  ariaLabel?: string;
  disabled?: boolean;
  clockFormat?: TemporalClockFormat;
  minuteStep?: number;
  clearable?: boolean;
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  minDate?: string;
  maxDate?: string;
  minTime?: string;
  maxTime?: string;
  shouldDisableDate?(date: string): boolean;
  shouldDisableTime?(time: string, date?: string): boolean;
  onOpenChange?(open: boolean): void;
  onMonthChange?(month: string): void;
  onInvalidValue?(value: string, reason: 'date' | 'time'): void;
}

export function dateAllowed(options: TemporalPickerSettings, date: string) {
  return (!options.minDate || date >= options.minDate) && (!options.maxDate || date <= options.maxDate) &&
    !options.shouldDisableDate?.(date);
}

export function timeAllowed(options: TemporalPickerSettings, time: string, date?: string) {
  return (!options.minTime || time >= options.minTime) && (!options.maxTime || time <= options.maxTime) &&
    !options.shouldDisableTime?.(time, date);
}

export type Endpoint = 'start' | 'end';
export function firstWeekday(locale: string): number {
  const regional = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const info = regional.getWeekInfo?.() ?? regional.weekInfo;
  if (info) return info.firstDay % 7;
  const region = regional.maximize().region;
  return regional.language === 'en' && ['US', 'CA', 'PH'].includes(region ?? '') ? 0 : 1;
}
export const pad = (value: number) => String(value).padStart(2, '0');
export const isoDate = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const datePart = (value?: string) => value?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? '';
export const timePart = (value?: string) => value?.match(/(?:T|\s)?(\d{2}:\d{2})/)?.[1] ?? '';
export const combine = (kind: TemporalPickerKind, date: string, time: string) =>
  kind === 'date' ? date : kind === 'time' ? time : date ? `${date}T${time}` : '';
export const asRange = (value: TemporalPickerSettings['value']) =>
  value != null && !Array.isArray(value) && typeof value === 'object' ? (value as TemporalRange) : {};
export const asValues = (value: TemporalPickerSettings['value']) =>
  typeof value === 'string' ? (value ? [value] : []) : Array.isArray(value) ? [...value] : [];

function temporalDate(value: string, kind: TemporalPickerKind): Date | null {
  if (kind !== 'time') return parseNeutralDateTime(value);
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

export function formatTemporal(
  value: string | undefined,
  kind: TemporalPickerKind,
  compact: boolean,
  locale: string,
  notSet: string,
  clock?: Intl.DateTimeFormat,
) {
  if (!value) return notSet;
  const date = temporalDate(value, kind);
  if (!date) return value;
  if (clock && kind !== 'date') {
    const time = clock.format(date);
    return kind === 'time' ? time : formatUserDate(date, compact, locale) + ' ' + time;
  }
  return kind === 'date'
    ? formatUserDate(date, compact, locale)
    : kind === 'time'
      ? formatUserTime(date, false, locale)
      : formatUserDateTime(date, compact, false, locale);
}

export function triggerEndpoint(value: string, kind: TemporalPickerKind, endpoint: Endpoint, locale: string, clock?: Intl.DateTimeFormat) {
  if (kind !== 'datetime') return formatTemporal(value, kind, true, locale, '', clock);
  const time = timePart(value);
  return time === (endpoint === 'start' ? '00:00' : '23:59')
    ? formatUserDate(temporalDate(value, kind), true, locale)
    : formatTemporal(value, kind, true, locale, '', clock);
}
