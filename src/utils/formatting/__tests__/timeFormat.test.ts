/** Checks that time format preserves invalid Date arguments to the direct time helpers. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveLocale, supportedLanguages } from '../../../localization/locale';
import { formatHourMinute12Hour, formatTime12Hour, formatTime12HourShort, formatUserDate,
  formatUserDateTime, formatUserTime, parseNeutralDateTime, usesTwelveHourClock } from '../timeFormat';

const NativeDateTimeFormat = Intl.DateTimeFormat;
function watchConstruction() {
  return vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locales, options) {
    return new NativeDateTimeFormat(locales, options);
  });
}

beforeEach(() => window.dispatchEvent(new Event('focus')));
afterEach(() => { vi.restoreAllMocks(); window.dispatchEvent(new Event('focus')); });

describe('localized date/time formatting', () => {
  it.each([...supportedLanguages, 'en-US', 'en-GB', 'fr-CA', 'es-MX', 'zh-TW', 'de_DE', 'invalid'])(
    'matches native formatting and clock conventions for %s', locale => {
      const resolved = resolveLocale(locale).locale;
      for (const date of [new Date(2026, 0, 15, 0, 4, 9), new Date(2026, 6, 15, 13, 45, 56)]) {
        for (const compact of [false, true]) for (const seconds of [false, true]) {
          const day = date.toLocaleDateString(resolved, compact
            ? { year: '2-digit', month: 'numeric', day: 'numeric' }
            : { year: 'numeric', month: 'short', day: 'numeric' });
          const time = date.toLocaleTimeString(resolved, { hour: 'numeric', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) });
          expect(formatUserDate(date, compact, locale)).toBe(day);
          expect(formatUserTime(date, seconds, locale)).toBe(time);
          expect(formatUserDateTime(date, compact, seconds, locale)).toBe(`${day} ${time}`);
          expect(seconds ? formatTime12Hour(date, locale) : formatTime12HourShort(date, locale)).toBe(time);
        }
      }
      const hour = new Date(); hour.setHours(13, 45, 0, 0);
      expect(formatHourMinute12Hour(13, 45, locale)).toBe(hour.toLocaleTimeString(resolved, { hour: 'numeric', minute: '2-digit' }));
      expect(usesTwelveHourClock(locale)).toBe(new Intl.DateTimeFormat(resolved, { hour: 'numeric' }).resolvedOptions().hour12 ?? false);
    },
  );

  it.each([null, undefined, '', 'invalid', new Date(NaN)])('preserves missing and invalid input: %s', value => {
    const expected = value == null ? '—' : String(value);
    expect(formatUserDate(value)).toBe(expected);
    expect(formatUserTime(value)).toBe(expected);
    expect(formatUserDateTime(value)).toBe(expected);
  });

  it('preserves invalid Date arguments to the direct time helpers', () => {
    const date = new Date(NaN);
    expect(formatTime12Hour(date)).toBe(date.toLocaleTimeString('en'));
    expect(formatTime12HourShort(date)).toBe(date.toLocaleTimeString('en'));
  });

  it('preserves date-only local dates and canonical instants', () => {
    const local = new Date(2026, 0, 15);
    expect(parseNeutralDateTime('2026-01-15')).toEqual(local);
    expect(formatUserDate('2026-01-15')).toBe(formatUserDate(local));
    const instant = Date.UTC(2026, 0, 15, 2, 30, 45);
    expect(formatUserDateTime(instant)).toBe(formatUserDateTime(new Date(instant)));
    expect(formatUserDateTime(new Date(instant).toISOString())).toBe(formatUserDateTime(instant));
  });
});

describe('formatter lifetime', () => {
  it('reuses formatters across changing row values and equivalent locale spellings', () => {
    const construct = watchConstruction();
    for (let row = 0; row < 100; row++) {
      const value = new Date(2026, 0, 15, 13, 45, row);
      formatUserDateTime(value, false, false, row % 2 ? 'en-US' : 'en_US');
      formatUserDateTime(value, true, true, 'en-US');
      usesTwelveHourClock('en-US');
    }
    expect(construct).toHaveBeenCalledTimes(5);
  });

  it.each(['focus', 'languagechange'])('recreates default-zone formatters on %s', event => {
    const construct = watchConstruction();
    formatUserTime(new Date()); formatUserTime(new Date());
    expect(construct).toHaveBeenCalledOnce();
    window.dispatchEvent(new Event(event));
    formatUserTime(new Date());
    expect(construct).toHaveBeenCalledTimes(2);
  });

  it('bounds retention across many distinct regional preferences', () => {
    const construct = watchConstruction();
    const date = new Date();
    for (let index = 0; index < 33; index++) formatUserTime(date, false, `en-x-cache-${index}`);
    expect(construct).toHaveBeenCalledTimes(33);
    formatUserTime(date, false, 'en-x-cache-32');
    expect(construct).toHaveBeenCalledTimes(33);
    formatUserTime(date, false, 'en-x-cache-0');
    expect(construct).toHaveBeenCalledTimes(34);
  });
});
