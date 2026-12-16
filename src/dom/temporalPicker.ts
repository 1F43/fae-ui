/** Opens the calendar and time controls and synchronizes their selections with the field. */

import { createDomId, themePixels } from '@fae-suite/core';
import { mountDropdown, positionDropdown } from './dropdownPosition';
import { createTranslator } from '../localization/locale';
import { attachScrollArea } from './scrollArea';
import { transientBackdropLayer, transientOverlayLayer } from './overlayLayers';
import { mountElement } from './control';
import { createDropdownChevron, setChevronOpen } from './dropdownChevron';
import { createCalendar } from './temporal/calendar';
import { createPopupNodes } from './temporal/popupNodes';
import { createTimeSpinner, type TimeSpinnerControls } from './temporal/timeSpinner';
import {
  asRange, asValues, combine, dateAllowed, datePart, timeAllowed, pad, formatTemporal,
  timePart, triggerEndpoint, type Endpoint, type TemporalPickerKind, type TemporalPickerMode, type TemporalPickerSettings,
} from './temporal/values';
export type { TemporalClockFormat, TemporalPickerKind, TemporalPickerMode, TemporalPickerSettings, TemporalRange, TemporalValue } from './temporal/values';

export function attachTemporalPicker(trigger: HTMLButtonElement, initial: TemporalPickerSettings) {
  const doc = trigger.ownerDocument,
    win = doc.defaultView!;
  let options = initial,
    locale = initial.locale ?? 'en',
    t = initial.t ?? createTranslator(locale);
  let endpoint: Endpoint = 'start';
  const times = { start: '00:00', end: '23:59', single: '00:00' };
  const label = doc.createElement('span'),
    arrow = createDropdownChevron(doc);
  trigger.type = 'button';
  trigger.className = 'app-temporal-picker-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.append(label, arrow);
  const popup = doc.createElement('div'),
    backdrop = doc.createElement('div');
  popup.className = 'app-temporal-picker-popover';
  popup.id = createDomId('ui-temporal');
  popup.setAttribute('role', 'dialog');
  const frame = doc.createElement('div'),
    viewport = doc.createElement('div'),
    footer = doc.createElement('div');
  frame.className = 'app-temporal-picker-scroll';
  viewport.className = 'app-temporal-picker-viewport';
  footer.className = 'app-temporal-picker-actions';
  frame.append(viewport);
  popup.append(frame, footer);
  let stopScroll: (() => void) | undefined;
  backdrop.className = 'app-temporal-picker-backdrop';
  popup.style.zIndex = transientOverlayLayer;
  backdrop.style.zIndex = transientBackdropLayer;
  let dropdown: ReturnType<typeof mountDropdown> | undefined;
  const elements = new Map<string, HTMLElement>();
  const timeControls: TimeSpinnerControls = { spinners: new Map(), periods: new Map() };
  const controlMaps = Object.values(timeControls);
  let clock: Intl.DateTimeFormat | undefined;
  const calendar = createCalendar(elements, paint);
  function selectedDate() {
    const range = asRange(options.value);
    return range[endpoint] ?? range.start ?? range.end ?? asValues(options.value)[0];
  }
  const format = (value?: string, compact = false) =>
    formatTemporal(value, options.kind, compact, locale, t('Not set'), clock);
  function position() {
    const style = win.getComputedStyle(popup);
    const minWidth = themePixels(style, '--temporal-picker-width', 316);
    const width = options.mode !== 'range' ? minWidth : options.kind === 'datetime'
      ? themePixels(style, '--temporal-picker-datetime-range-width', 430)
      : themePixels(style, '--temporal-picker-range-width', 360);
    const rect = trigger.getBoundingClientRect();
    const contentHeight = viewport.scrollHeight;
    positionDropdown(popup, rect, style, {
      width, minWidth,
      estimatedHeight: contentHeight
        ? contentHeight + footer.offsetHeight + popup.offsetHeight - popup.clientHeight
        : options.kind === 'time' ? 236 : 480,
      topOffset: themePixels(style, '--ui-popup-gap', 5),
    });
  }
  function close(restore = false, notify = true) {
    const wasOpen = !!dropdown;
    dropdown?.dispose();
    dropdown = undefined;
    for (const controls of controlMaps) {
      for (const control of controls.values()) control.dispose();
      controls.clear();
    }
    elements.clear();
    stopScroll?.();
    stopScroll = undefined;
    viewport.replaceChildren();
    footer.replaceChildren();
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
    arrow.removeAttribute('data-open');
    if (restore && !options.disabled) trigger.focus({ preventScroll: true });
    if (wasOpen && notify) options.onOpenChange?.(false);
  }
  function allowedTime(time: string, date?: string) {
    if (timeAllowed(options, time, date)) return time;
    const [hour, minute] = (options.minTime || '00:00').split(':').map(Number);
    for (let i = hour * 60 + minute; i < 1440; i++) {
      const next = pad(Math.floor(i / 60)) + ':' + pad(i % 60);
      if (options.maxTime && next > options.maxTime) break;
      if (timeAllowed(options, next, date)) return next;
    }
  }
  function paint() {
    const { kind, value, mode = 'single' } = options,
      range = asRange(value),
      values = asValues(value);
    const choose = t(kind === 'date' ? 'Choose date' : kind === 'time' ? 'Choose time' : 'Choose datetime');
    const name = options.ariaLabel ?? choose;
    trigger.setAttribute('aria-label', name);
    trigger.setAttribute('aria-expanded', String(!!dropdown));
    trigger.disabled = !!options.disabled;
    setChevronOpen(arrow, !!dropdown);
    if (mode !== 'range') {
      label.textContent = values[0] ? format(values[0], true) + (values.length > 1 ? ' +' + (values.length - 1) : '') : choose;
    }
    else if (!range.start && !range.end)
      label.textContent = t(
        kind === 'date' ? 'Choose date range' : kind === 'time' ? 'Choose time range' : 'Choose datetime range',
      );
    else {
      const start = range.start && triggerEndpoint(range.start, kind, 'start', locale, clock),
        end = range.end && triggerEndpoint(range.end, kind, 'end', locale, clock);
      label.textContent =
        start && end
          ? start === end
            ? start
            : start + ' — ' + end
          : start
            ? t('From {date}', { date: start })
            : t('Until {date}', { date: end! });
    }
    if (!dropdown) return;
    popup.setAttribute('aria-label', name);
    const hadFocus = popup.contains(doc.activeElement);
    const nodes = createPopupNodes(doc, elements, () => !options.disabled);
    const { seen, children, text, button, section } = nodes;
    function emit(next: Parameters<typeof options.onChange>[0]) {
      if (!options.disabled) options.onChange(next);
    }
    const blocks: HTMLElement[] = [];
    if (mode === 'range') {
      const endpoints = (['start', 'end'] as const).map((key) => {
        const tab = button(key, '', () => {
          endpoint = key;
          if (range[key]) calendar.reset(range[key]);
          paint();
        });
        tab.setAttribute('role', 'tab');
        tab.tabIndex = endpoint === key ? 0 : -1;
        tab.onkeydown = event => {
          if (event.isComposing || event.defaultPrevented) return;
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === 'Home' ? 'start' : event.key === 'End' ? 'end' : key === 'start' ? 'end' : 'start';
          const target = elements.get(next);
          target?.click();
          target?.focus();
        };
        tab.setAttribute('aria-selected', String(endpoint === key));
        return children(tab, [
          text(key + '-name', 'span', t(key === 'start' ? 'From' : 'Until')),
          text(key + '-value', 'strong', format(range[key], true)),
        ]);
      });
      const list = section('endpoints', 'app-temporal-endpoints', endpoints);
      list.setAttribute('role', 'tablist');
      list.setAttribute('aria-label', t('Range endpoint'));
      blocks.push(list);
    }
    if (kind !== 'time') {
      const selectDay = (day: string) => {
        if (!dateAllowed(options, day)) return;
        const key = mode === 'range' ? endpoint : 'single';
        const time = kind === 'datetime' ? allowedTime(times[key], day) : times[key];
        if (time === undefined) {
          options.onInvalidValue?.(combine(kind, day, times[key]), 'time');
          return;
        }
        times[key] = time;
        if (mode === 'range') {
          if (endpoint === 'start' && !range.end) endpoint = 'end';
          emit({ ...range, [key]: combine(kind, day, time) });
          paint();
        } else {
          const next = combine(kind, day, time);
          if (mode === 'single') emit(next);
          else {
            const old = values.find((item) => datePart(item) === day);
            emit(old ? values.filter((item) => item !== old) : [...values, next].sort());
          }
        }
      };
      blocks.push(...calendar.render(nodes, options, locale, t, selectDay));
    }
    const spinner = createTimeSpinner(nodes, timeControls, locale, t, options.clockFormat, options.minuteStep);
    const timeField = (key: Endpoint | 'single') =>
      spinner(
        'time-' + key,
        t(key === 'start' ? 'From time' : key === 'end' ? 'Until time' : 'Time'),
        times[key],
        (next) => {
          const date = datePart(mode === 'range' ? range[key as Endpoint] : values[0]) || undefined;
          const invalidDate = date !== undefined && !dateAllowed(options, date);
          if (invalidDate || !timeAllowed(options, next, date)) {
            options.onInvalidValue?.(combine(kind, date ?? '', next), invalidDate ? 'date' : 'time');
            paint();
            return;
          }
          times[key] = next;
          if (mode === 'range') {
            const k = key as Endpoint;
            if (kind === 'time' || range[k]) emit({ ...range, [k]: combine(kind, datePart(range[k]), next) });
          } else if (mode === 'single' && (kind === 'time' || datePart(values[0])))
            emit(combine(kind, datePart(values[0]), next));
          paint();
        },
      );
    if (kind !== 'date') {
      if (kind === 'time' && mode === 'multiple')
        blocks.push(
          section(
            'multi-times',
            'app-temporal-time-pair',
            values.map((item, i) =>
              section('entry-' + i, 'app-temporal-multiple-time', [
                spinner('existing-' + i, t('Time') + ' ' + (i + 1), item, (next) => {
                  if (!timeAllowed(options, next)) {
                    options.onInvalidValue?.(next, 'time');
                    paint();
                  } else if (!values.some((v, j) => j !== i && v === next))
                    emit(values.map((v, j) => (j === i ? next : v)));
                }),
                button(
                  'remove-' + i,
                  t('Remove'),
                  () => emit(values.filter((_, j) => i !== j)),
                  'panel-button',
                  t('Remove {label}', { label: format(item) }),
                ),
              ]),
            ),
          ),
        );
      blocks.push(
        mode === 'range' && kind === 'time'
          ? section('range-time', 'app-temporal-time-pair', [timeField('start'), timeField('end')])
          : timeField(mode === 'range' ? endpoint : 'single'),
      );
    }
    const preview = section(
      'preview',
      'app-temporal-preview',
      mode === 'range'
        ? [
            section(
              'preview-pair',
              '',
              (['start', 'end'] as const).map((key) =>
                section('preview-' + key, '', [
                  text('preview-title-' + key, 'small', t(key === 'start' ? 'From' : 'Until')),
                  text('preview-value-' + key, 'strong', format(range[key])),
                ]),
              ),
            ),
          ]
        : [text('preview-one', 'strong', values.length ? values.map((v) => format(v)).join(', ') : t('Not set'))],
    );
    preview.setAttribute('aria-live', 'polite');
    blocks.push(preview);
    const actions: HTMLElement[] = [];
    if (kind === 'time' && mode === 'multiple') {
      const add = button('add', t('Add time'), () => emit([...values, times.single]), 'panel-button');
      add.disabled = values.includes(times.single) || !timeAllowed(options, times.single);
      actions.push(add);
    }
    if (options.clearable !== false && mode === 'range' && range[endpoint])
      actions.push(
        button(
          'clear-endpoint',
          t(endpoint === 'start' ? 'Clear from' : 'Clear until'),
          () => {
            const next = { ...range };
            delete next[endpoint];
            emit(next);
          },
          'panel-button',
        ),
      );
    if (options.clearable !== false) {
      actions.push(button(
        'clear',
        t('Clear all'),
        () => emit(mode === 'range' ? {} : mode === 'multiple' ? [] : ''),
        'panel-button',
      ));
    }
    actions.push(button('done', t('Done'), () => close(true), 'panel-button'));
    children(viewport, blocks);
    children(footer, actions);
    for (const [key, node] of elements)
      if (!seen.has(key)) {
        for (const controls of controlMaps) {
          controls.get(key)?.dispose();
          controls.delete(key);
        }
        node.remove();
        elements.delete(key);
      }
    if (hadFocus && doc.activeElement === doc.body) {
      const next = popup.querySelector<HTMLElement>('.app-temporal-picker-calendar [tabindex="0"], input:enabled, button:enabled[tabindex="0"]');
      (next ?? elements.get('done'))?.focus({ preventScroll: true });
    }
    position();
  }
  function show() {
    if (options.disabled || dropdown) return;
    calendar.reset(selectedDate());
    trigger.setAttribute('aria-controls', popup.id);
    dropdown = mountDropdown(trigger, popup, position, backdrop);
    stopScroll = attachScrollArea(frame, viewport, { axis: 'y', observeContent: true });
    paint();
    const focus =
      popup.querySelector<HTMLElement>(
        '.app-temporal-picker-calendar [tabindex="0"], [role="tab"][aria-selected="true"]',
      ) ?? popup.querySelector<HTMLElement>('button,input');
    focus?.focus({ preventScroll: true });
    options.onOpenChange?.(true);
  }
  backdrop.onpointerdown = () => close();
  popup.onkeydown = (event) => {
    if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  };
  trigger.onkeydown = (event) => {
    if (dropdown && event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };
  trigger.onclick = () => {
    if (dropdown) close();
    else show();
  };
  function update(next: TemporalPickerSettings) {
    const presetChanged = next.kind !== options.kind || (next.mode ?? 'single') !== (options.mode ?? 'single');
    const valueChanged = next === initial || next.value !== options.value || presetChanged;
    const previousDate = datePart(selectedDate());
    const clockChanged = next === initial || next.locale !== options.locale || next.clockFormat !== options.clockFormat;
    const limitsChanged = valueChanged || next.minTime !== options.minTime || next.maxTime !== options.maxTime ||
      next.shouldDisableTime !== options.shouldDisableTime;
    options = next;
    if (clockChanged) {
      try {
        locale = Intl.getCanonicalLocales(next.locale?.replace(/_/g, '-') ?? 'en')[0] ?? 'en';
      } catch {
        locale = 'en';
      }
    }
    t = next.t ?? createTranslator(locale);
    if (clockChanged) {
      clock = !next.clockFormat || next.clockFormat === 'locale' ? undefined : new Intl.DateTimeFormat(locale, {
        hour: next.clockFormat === '24-hour' ? '2-digit' : 'numeric',
        minute: '2-digit',
        hourCycle: next.clockFormat === '24-hour' ? 'h23' : 'h12',
      });
    }
    if (presetChanged) endpoint = 'start';
    if (presetChanged || (dropdown && next.mode !== 'multiple' && previousDate !== datePart(selectedDate()))) {
      const current = selectedDate();
      if (current || presetChanged) calendar.reset(current);
    }
    if (valueChanged) {
      const range = asRange(next.value);
      times.start = timePart(range.start) || (presetChanged ? '00:00' : times.start);
      times.end = timePart(range.end) || (presetChanged ? '23:59' : times.end);
      times.single = timePart(asValues(next.value)[0]) || (presetChanged ? '00:00' : times.single);
    }
    if (limitsChanged && next.kind !== 'date') {
      const range = asRange(next.value);
      const dates = { start: range.start, end: range.end, single: asValues(next.value)[0] };
      const keys = next.mode === 'range' ? ['start', 'end'] as const : ['single'] as const;
      for (const key of keys) {
        const date = next.kind === 'datetime' ? datePart(dates[key]) || undefined : undefined;
        times[key] = allowedTime(times[key], date) ?? times[key];
      }
    }
    if (next.disabled && dropdown) close();
    paint();
  }
  update(initial);
  return {
    update,
    dispose() {
      close(false, false);
      trigger.onclick = null;
      trigger.onkeydown = null;
      label.remove();
      arrow.remove();
    },
  };
}
export function createTemporalPicker<M extends TemporalPickerMode = 'single'>(
  host: HTMLElement, settings: TemporalPickerSettings<M>,
) {
  const view = mountElement(host, 'button', attachTemporalPicker, settings);
  return {
    update<N extends TemporalPickerMode = 'single'>(next: TemporalPickerSettings<N>) {
      view.update(next);
    },
    dispose: view.dispose,
  };
}

export type DateOrTimeSettings<M extends TemporalPickerMode = TemporalPickerMode> = Omit<TemporalPickerSettings<M>, 'kind'>;
function picker(kind: TemporalPickerKind) {
  return <M extends TemporalPickerMode = 'single'>(host: HTMLElement, options: DateOrTimeSettings<M>) => {
    const view = createTemporalPicker(host, { ...options, kind });
    return {
      update<N extends TemporalPickerMode = 'single'>(next: DateOrTimeSettings<N>) {
        view.update({ ...next, kind });
      },
      dispose: view.dispose,
    };
  };
}
export const createDatePicker = picker('date');
export const createTimePicker = picker('time');
export const createDateTimePicker = picker('datetime');
