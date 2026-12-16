/** Manages visibility for status controls. */

import { attachScrollArea } from './scrollArea';
import { createCheckMark } from './checkMark';
import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';
import { createTranslator, type Translator } from '../localization/locale';

export interface MeterSettings {
  label: SurfaceContent;
  value: number;
  min?: number;
  max?: number;
  valueText?: string;
  valueLabel?: string;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  showValue?: boolean;
  tone?: 'accent' | 'success' | 'warning' | 'error';
  animate?: boolean;
  compact?: boolean;
  className?: string;
}

export function attachMeter(root: HTMLDivElement, initial: MeterSettings) {
  const doc = root.ownerDocument;
  const header = doc.createElement('div');
  const label = doc.createElement('span');
  const display = doc.createElement('span');
  const track = doc.createElement('div');
  const fill = doc.createElement('div');
  header.className = 'ui-meter__header';
  track.className = 'ui-progress-bar';
  fill.className = 'ui-progress-fill';
  track.setAttribute('role', 'meter');
  display.setAttribute('aria-hidden', 'true');
  root.append(header, track);
  header.append(label, display);
  track.append(fill);
  function update(next: MeterSettings) {
    const min = Number.isFinite(next.min) ? next.min! : 0;
    const max = Number.isFinite(next.max) && next.max! > min ? next.max! : min + 100;
    const value = Number.isFinite(next.value) ? Math.min(max, Math.max(min, next.value)) : min;
    const ratio = (value - min) / (max - min);
    const formatted = next.valueText ?? new Intl.NumberFormat(
      next.locale, next.formatOptions ?? { style: 'percent' },
    ).format(next.formatOptions?.style === 'percent' || !next.formatOptions ? ratio : value);
    root.className = ['ui-meter', next.className].filter(Boolean).join(' ');
    content(label, next.label);
    display.hidden = next.showValue === false;
    display.textContent = next.valueLabel ?? formatted;
    track.dataset.tone = next.tone ?? 'accent';
    track.toggleAttribute('data-animated', next.animate !== false);
    track.toggleAttribute('data-compact', !!next.compact);
    track.setAttribute('aria-label', typeof next.label === 'string' ? next.label : label.textContent || 'Meter');
    track.setAttribute('aria-valuemin', String(min));
    track.setAttribute('aria-valuemax', String(max));
    track.setAttribute('aria-valuenow', String(value));
    track.setAttribute('aria-valuetext', next.valueText ?? next.valueLabel ?? formatted);
    fill.style.setProperty('--progress-ratio', String(ratio));
  }
  update(initial);
  return { update, dispose() { root.replaceChildren(); } };
}

export function createMeter(host: HTMLElement, settings: MeterSettings) {
  return mountElement(host, 'div', attachMeter, settings);
}

export interface ProgressListItem {
  id: string;
  label: SurfaceContent;
  description?: SurfaceContent;
  status?: 'complete' | 'current' | 'incomplete';
}

export interface ProgressListSettings {
  label: string;
  items: readonly ProgressListItem[];
  selectedKey?: string;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  t?: Translator;
}

export function attachProgressList(list: HTMLOListElement, initial: ProgressListSettings) {
  const doc = list.ownerDocument;
  const rows = new Map<string, {
    row: HTMLLIElement; mark: HTMLSpanElement; label: HTMLSpanElement;
    description: HTMLSpanElement; status: HTMLSpanElement;
  }>();
  const english = createTranslator();
  function update(next: ProgressListSettings) {
    list.className = ['ui-progress-list', 'ui-scroll-viewport', next.className].filter(Boolean).join(' ');
    list.dataset.orientation = next.orientation ?? 'horizontal';
    list.setAttribute('aria-label', next.label);
    const activeIndex = next.items.findIndex(item => item.id === next.selectedKey);
    const keys = new Set(next.items.map(item => item.id));
    if (keys.size !== next.items.length) throw new Error('Progress list IDs must be unique');
    for (const [id, entry] of rows) {
      if (keys.has(id)) continue;
      entry.row.remove();
      rows.delete(id);
    }
    next.items.forEach((item, index) => {
      let entry = rows.get(item.id);
      if (!entry) {
        const row = doc.createElement('li');
        const mark = doc.createElement('span');
        const body = doc.createElement('div');
        const label = doc.createElement('span');
        const description = doc.createElement('span');
        const status = doc.createElement('span');
        mark.className = 'ui-progress-list__mark';
        mark.setAttribute('aria-hidden', 'true');
        description.className = 'ui-field-description';
        status.className = 'ui-control-sr-only';
        row.append(mark, body);
        body.append(label, description, status);
        entry = { row, mark, label, description, status };
        rows.set(item.id, entry);
      }
      const { row, mark, label, description, status } = entry;
      const state = item.status ?? (index === activeIndex ? 'current' : index < activeIndex ? 'complete' : 'incomplete');
      if (state === 'current') row.setAttribute('aria-current', 'step');
      else row.removeAttribute('aria-current');
      const number = String(index + 1);
      if (state === 'complete') {
        if (row.dataset.status !== 'complete') mark.replaceChildren(createCheckMark(doc));
      } else if (mark.textContent !== number) {
        const numeral = doc.createElement('span');
        numeral.textContent = number;
        mark.replaceChildren(numeral);
      }
      row.dataset.status = state;
      status.textContent = (next.t ?? english)(state === 'complete' ? 'Completed' : state === 'current' ? 'Current step' : 'Not completed');
      content(label, item.label);
      content(description, item.description);
      description.hidden = item.description === undefined;
      if (list.children[index] !== row) list.insertBefore(row, list.children[index] ?? null);
    });
  }
  update(initial);
  return { update, dispose() { rows.clear(); list.replaceChildren(); } };
}

export function createProgressList(host: HTMLElement, settings: ProgressListSettings) {
  return mountElement(host, 'div', (frame, initial) => {
    frame.className = 'ui-progress-list__frame';
    const list = frame.appendChild(frame.ownerDocument.createElement('ol'));
    const control = attachProgressList(list, initial);
    const stopScroll = attachScrollArea(frame, list, { axis: 'x', observeContent: true, measureOnMount: false });
    return { update: control.update, dispose() { stopScroll(); control.dispose(); } };
  }, settings);
}
