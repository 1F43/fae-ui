/** Builds the calendar grid and handles navigation and date selection. */

import type { Translator } from '../../localization/locale';
import { formatUserDate, parseNeutralDateTime } from '../../utils/formatting/timeFormat';
import type { createPopupNodes } from './popupNodes';
import { ChevronLeftIcon, ChevronRightIcon } from '../icons/navigation';
import { renderIcon } from '../renderIcon';
import { asRange, asValues, dateAllowed, datePart, firstWeekday, isoDate, type TemporalPickerSettings } from './values';

function calendarTarget(date: Date, event: KeyboardEvent, weekStart: number, options: TemporalPickerSettings) {
  const column = (date.getDay() - weekStart + 7) % 7;
  const key = event.key;
  let direction: number;
  if (key === 'PageDown' || key === 'PageUp') {
    direction = key === 'PageUp' ? -1 : 1;
    const day = date.getDate();
    date.setMonth(date.getMonth() + direction * (event.shiftKey ? 12 : 1), 1);
    date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  } else {
    let offset: number;
    if (key === 'ArrowUp' || key === 'ArrowDown') offset = key === 'ArrowUp' ? -7 : 7;
    else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const target = event.currentTarget as HTMLElement;
      const rtl = target.ownerDocument.defaultView!.getComputedStyle(target).direction === 'rtl';
      offset = (key === 'ArrowLeft') !== rtl ? -1 : 1;
    } else if (key === 'Home') offset = -column;
    else if (key === 'End') offset = 6 - column;
    else return;
    direction = offset < 0 ? -1 : 1;
    date.setDate(date.getDate() + offset);
  }
  event.preventDefault();
  if (key === 'Home') direction = 1;
  if (key === 'End') direction = -1;
  const attempts = key === 'Home' || key === 'End' ? 7 : 31;
  for (let i = 0; i < attempts; i++) {
    if (dateAllowed(options, isoDate(date))) return date;
    date.setDate(date.getDate() + direction);
  }
}

export function createCalendar(elements: Map<string, HTMLElement>, paint: () => void) {
  let month = new Date();
  let yearPage = month.getFullYear();
  let selector: 'month' | 'year' | undefined;
  let language: string | undefined;
  let calendar: { months: string[]; weekdays: string[] } | undefined;

  function reset(value?: string) {
    month = parseNeutralDateTime(datePart(value)) ?? new Date();
    yearPage = month.getFullYear();
    selector = undefined;
  }

  function render(
    nodes: ReturnType<typeof createPopupNodes>,
    options: TemporalPickerSettings,
    locale: string,
    t: Translator,
    select: (day: string) => void,
  ) {
    const { button, text, section, el } = nodes;
    const { mode, value } = options;
    const range = asRange(value);
    const values = asValues(value);
    const year = month.getFullYear(), m = month.getMonth();
    const blocks: HTMLElement[] = [];
    if (language !== locale) {
      calendar = undefined;
      language = locale;
    }
    if (!calendar) {
      const months = new Intl.DateTimeFormat(locale, { month: 'short' });
      const weekdays = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
      calendar = {
        months: Array.from({ length: 12 }, (_, i) => months.format(new Date(2024, i, 1))),
        weekdays: Array.from({ length: 7 }, (_, i) => weekdays.format(new Date(2024, 0, 7 + i))),
      };
    }
    const { months, weekdays } = calendar;
    const view = (y: number, i: number) => {
      month = new Date(y, i, 1);
      paint();
      options.onMonthChange?.(isoDate(month));
    };
    function arrow(key: string, direction: 'left' | 'right', action: () => void, label: string) {
      const node = button(key, '', action, 'app-temporal-calendar-arrow', label);
      if (!node.firstElementChild) {
        const icon = direction === 'left' ? ChevronLeftIcon : ChevronRightIcon;
        node.append(renderIcon(node.ownerDocument, icon({})));
      }
      return node;
    }
    blocks.push(
      section('monthnav', 'app-temporal-picker-month', [
        arrow('prev', 'left', () => view(year, m - 1), t('Previous month')),
        button(
          'month-button',
          months[m],
          () => {
            selector = selector === 'month' ? undefined : 'month';
            paint();
          },
          'is-period',
        ),
        button(
          'year-button',
          String(year),
          () => {
            yearPage = year;
            selector = selector === 'year' ? undefined : 'year';
            paint();
          },
          'is-period',
        ),
        arrow('next', 'right', () => view(year, m + 1), t('Next month')),
      ]),
    );
    if (selector === 'month')
      blocks.push(
        section(
          'months',
          'app-temporal-month-grid',
          months.map((title, i) =>
            button(
              'month-' + i,
              title,
              () => {
                selector = undefined;
                view(year, i);
                elements.get('month-button')?.focus();
              },
              i === m ? 'is-selected' : '',
            ),
          ),
        ),
      );
    else if (selector === 'year')
      blocks.push(
        section('years', 'app-temporal-year-picker', [
          section('yearnav', 'app-temporal-year-picker-nav', [
            arrow(
              'prev-years',
              'left',
              () => {
                yearPage -= 12;
                paint();
              },
              t('Previous twelve years'),
            ),
            text('years-span', 'span', yearPage - 5 + '–' + (yearPage + 6)),
            arrow(
              'next-years',
              'right',
              () => {
                yearPage += 12;
                paint();
              },
              t('Next twelve years'),
            ),
          ]),
          section(
            'year-grid',
            'app-temporal-year-grid',
            Array.from({ length: 12 }, (_, i) => {
              const y = yearPage - 5 + i;
              return button(
                'year-' + y,
                String(y),
                () => {
                  selector = undefined;
                  view(y, m);
                  elements.get('year-button')?.focus();
                },
                y === year ? 'is-selected' : '',
              );
            }),
          ),
        ]),
      );
    else {
      const weekStart = options.firstDayOfWeek ?? firstWeekday(locale),
        days: HTMLElement[] = [];
      for (let i = 0; i < 7; i++)
        days.push(
          text(
            'weekday-' + i,
            'span',
            weekdays[(i + weekStart) % 7],
            'is-weekday',
          ),
        );
      for (let i = 0; i < (new Date(year, m, 1).getDay() - weekStart + 7) % 7; i++)
        days.push(el('blank-' + i, 'span'));
      const selected = new Set((mode === 'range' ? [range.start, range.end] : values).map(datePart));
      const lastDay = new Date(year, m + 1, 0).getDate();
      let first: HTMLButtonElement | undefined;
      let chosen: HTMLButtonElement | undefined;
      let current: HTMLButtonElement | undefined;
      for (let i = 1; i <= lastDay; i++) {
        const date = new Date(year, m, i);
        const day = isoDate(date);
        const inside =
          mode === 'range' &&
          range.start &&
          range.end &&
          day > datePart(range.start) &&
          day < datePart(range.end);
        const dayButton = button(
          day,
          String(i),
          () => select(day),
          selected.has(day) ? 'is-selected' : inside ? 'is-in-range' : '',
          formatUserDate(date, false, locale),
        );
        dayButton.disabled = !dateAllowed(options, day);
        dayButton.setAttribute('aria-pressed', String(selected.has(day)));
        dayButton.tabIndex = -1;
        if (!dayButton.disabled) {
          first ??= dayButton;
          if (selected.has(day)) chosen ??= dayButton;
          if (dayButton === dayButton.ownerDocument.activeElement) current = dayButton;
        }
        dayButton.onfocus = () => {
          if (current) current.tabIndex = -1;
          current = dayButton;
          current.tabIndex = 0;
        };
        dayButton.onkeydown = event => {
          if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
          const target = calendarTarget(new Date(year, m, i), event, weekStart, options);
          if (!target) return;
          if (target.getMonth() !== m || target.getFullYear() !== year)
            view(target.getFullYear(), target.getMonth());
          elements.get(isoDate(target))?.focus();
        };
        days.push(dayButton);
      }
      current ??= chosen ?? first;
      if (current) current.tabIndex = 0;
      blocks.push(section('calendar', 'app-temporal-picker-calendar', days));
    }
    return blocks;
  }

  return { render, reset };
}
