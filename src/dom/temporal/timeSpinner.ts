/** Defines time spinner fields for twelve, choices, and spinners. */

import type { Translator } from '../../localization/locale';
import { usesTwelveHourClock } from '../../utils/formatting/timeFormat';
import { attachModeToggle, type ChoiceSettings } from '../choices';
import { attachNumberInput } from '../numberInput';
import type { createPopupNodes } from './popupNodes';
import { pad, type TemporalClockFormat } from './values';

const dayPeriods = ['am', 'pm'] as const;
type DayPeriod = (typeof dayPeriods)[number];
const localePeriods = new Map<string, {
  twelve: boolean;
  choices?: readonly { value: DayPeriod; label: string }[];
}>();

function periodSettings(locale: string, format: TemporalClockFormat) {
  const key = locale + ':' + format;
  const cached = localePeriods.get(key);
  if (cached) return cached;
  const twelve = format === 'locale' ? usesTwelveHourClock(locale) : format === '12-hour';
  const formatter = twelve ? new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true }) : undefined;
  const choices = formatter && dayPeriods.map((value, index) => ({
    value,
    label: formatter.formatToParts(new Date(2024, 0, 1, index * 12))
      .find(part => part.type === 'dayPeriod')?.value ?? value.toUpperCase(),
  }));
  const settings = { twelve, choices };
  if (localePeriods.size >= 32) localePeriods.delete(localePeriods.keys().next().value!);
  localePeriods.set(key, settings);
  return settings;
}

export interface TimeSpinnerControls {
  spinners: Map<string, ReturnType<typeof attachNumberInput>>;
  periods: Map<string, ReturnType<typeof attachModeToggle<DayPeriod>>>;
}

export function createTimeSpinner(
  { el, text, section }: ReturnType<typeof createPopupNodes>,
  { spinners, periods }: TimeSpinnerControls,
  locale: string,
  t: Translator,
  clockFormat: TemporalClockFormat = 'locale',
  minuteStep = 1,
) {
  const { twelve, choices } = periodSettings(locale, clockFormat);
  const step = Number.isFinite(minuteStep) ? Math.min(59, Math.max(1, Math.trunc(minuteStep))) : 1;

  function spinner(key: string, title: string, time: string, change: (time: string) => void) {
    const [h, m] = time.split(':').map(Number),
      hour = Math.min(23, Math.max(0, h || 0)),
      minute = Math.min(59, Math.max(0, m || 0));
    const pm = hour >= 12;
    const commit = (h: number, m: number) => {
      if (Number.isInteger(h) && Number.isInteger(m))
        change(pad(Math.min(23, Math.max(0, h))) + ':' + pad(Math.min(59, Math.max(0, m))));
    };
    function field(
      unit: 'hour' | 'minute',
      value: number,
      min: number,
      max: number,
      onChange: (n: number) => void,
    ) {
      const id = key + '-' + unit,
        node = el(id, 'div', 'number-input-wrapper number-input-control app-temporal-time-spin');
      const opts = {
        className: 'app-temporal-time-spin',
        ariaLabel: t(unit === 'hour' ? '{label} hour' : '{label} minute', { label: title }),
        locale,
        t,
        value,
        min,
        max,
        step: unit === 'minute' ? step : 1,
        onChange,
      };
      const control = spinners.get(id);
      if (control) control.update(opts);
      else spinners.set(id, attachNumberInput(node, opts));
      return node;
    }
    const fields = [
      field('hour', twelve ? hour % 12 || 12 : hour, twelve ? 1 : 0, twelve ? 12 : 23, (n) =>
        commit(twelve ? (Math.min(12, Math.max(1, n)) % 12) + (pm ? 12 : 0) : n, minute),
      ),
      text(key + '-colon', 'span', ':', 'app-temporal-time-colon'),
      field('minute', minute, 0, 59, (n) => commit(hour, n)),
    ];
    if (choices) {
      const id = key + '-periods';
      const group = el(id, 'div', 'app-mode-toggle app-temporal-meridiem');
      const options: ChoiceSettings<DayPeriod> = {
        options: choices,
        value: pm ? 'pm' : 'am',
        className: 'app-temporal-meridiem',
        ariaLabel: t('{label} {am} or {pm}', { label: title, am: choices[0].label, pm: choices[1].label }),
        onChange(period) { commit((hour % 12) + (period === 'pm' ? 12 : 0), minute); },
      };
      const control = periods.get(id);
      if (control) control.update(options);
      else periods.set(id, attachModeToggle(group, options));
      fields.push(group);
    }
    const result = section(key + '-wrap', 'app-temporal-time-control', [
      section(key + '-fields', 'app-temporal-time-fields', fields),
    ]);
    result.setAttribute('aria-label', title);
    return result;
  }
  return spinner;
}
