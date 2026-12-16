/** Provides option results, option status, and message for option list. */

import {
  Virtualizer, elementScroll, observeElementOffset, observeElementRect,
} from '@tanstack/virtual-core';
import { comboBoxItems, type ComboBoxOption } from './comboBoxOptions';
import { optionListMetrics } from './optionListMetrics';
import type { Translator } from '../localization/locale';

export interface OptionResults {
  loading?: boolean;
  emptyMessage?: string;
  onLoadMore?(): void;
  virtualize?: boolean;
}

export function updateOptionStatus(
  status: HTMLElement, more: HTMLButtonElement, count: number, settings: OptionResults, t: Translator,
) {
  status.hidden = count > 0 && !settings.loading;
  const message = settings.loading ? t('Loading') : settings.emptyMessage ?? t('No options found');
  if (status.textContent !== message) status.textContent = message;
  more.hidden = !settings.onLoadMore;
  more.disabled = !!settings.loading;
  const label = t('Load more');
  if (more.textContent !== label) more.textContent = label;
}

export function createOptionList<T extends ComboBoxOption>(
  list: HTMLDivElement,
  viewport: HTMLDivElement,
  createRow: (option: T, index: number) => HTMLElement,
  activeIndex: () => number,
  onDraw: () => void,
) {
  const win = list.ownerDocument.defaultView!;
  const rows = new Map<number, HTMLElement>();
  let items: ReturnType<typeof comboBoxItems<T>> = [];
  let positions: number[] = [];
  let virtual: Virtualizer<HTMLDivElement, HTMLElement> | undefined;
  let detach: (() => void) | undefined;
  let frame: number | undefined;

  function clear() {
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    frame = undefined;
    detach?.();
    detach = undefined;
    virtual = undefined;
    rows.clear();
    items = [];
    positions = [];
    list.replaceChildren();
    list.style.height = '';
    list.classList.remove('is-windowed');
  }

  function mount(index: number) {
    const entry = items[index];
    if (entry.option && entry.optionIndex !== undefined) {
      const row = createRow(entry.option, entry.optionIndex);
      row.setAttribute('role', 'option');
      row.setAttribute('aria-posinset', String(entry.optionIndex + 1));
      row.setAttribute('aria-setsize', String(positions.length));
      return row;
    }
    const heading = list.ownerDocument.createElement('div');
    heading.className = 'app-combobox-group-label';
    heading.textContent = entry.group ?? '';
    heading.setAttribute('role', 'presentation');
    return heading;
  }

  function visibleSlots() {
    if (!virtual) return items.map((_, index) => ({ index, start: 0 }));
    const slots = virtual.getVirtualItems();
    const active = virtual.measurementsCache[positions[activeIndex()]];
    if (!active || slots.some(slot => slot.index === active.index)) return slots;
    return [...slots, active].sort((a, b) => a.index - b.index);
  }

  function draw() {
    const slots = visibleSlots();
    if (virtual) {
      list.style.height = virtual.getTotalSize() + 'px';
      const wanted = new Set(slots.map(slot => slot.index));
      let removed = false;
      for (const [index, row] of rows) {
        if (wanted.has(index)) continue;
        row.remove();
        rows.delete(index);
        removed = true;
      }
      if (removed) virtual.measureElement(null);
    }
    let next = list.firstElementChild;
    for (const { index, start } of slots) {
      let row = rows.get(index);
      if (!row) {
        row = mount(index);
        if (virtual) {
          row.classList.add('app-combobox-virtual-item');
          row.dataset.index = String(index);
        }
        rows.set(index, row);
        list.insertBefore(row, next);
      }
      next = row.nextElementSibling;
      if (virtual) {
        const transform = 'translateY(' + start + 'px)';
        if (row.style.transform !== transform) row.style.transform = transform;
      }
    }
    // Measure after all insertions so the browser can lay out the rows together.
    if (virtual) for (const { index } of slots) virtual.measureElement(rows.get(index)!);
    onDraw();
  }

  function schedule() {
    if (frame !== undefined) return;
    frame = win.requestAnimationFrame(() => {
      frame = undefined;
      draw();
    });
  }

  function reset(options: readonly T[], virtualize?: boolean) {
    clear();
    items = comboBoxItems(options);
    items.forEach((item, index) => {
      if (item.optionIndex !== undefined) positions[item.optionIndex] = index;
    });
    if (items.length && (virtualize ?? items.length > 100)) {
      list.classList.add('is-windowed');
      const { row, group, ...metrics } = optionListMetrics(list, viewport);
      virtual = new Virtualizer({
        count: items.length,
        getScrollElement: () => viewport,
        getItemKey: index => items[index].key,
        ...metrics,
        estimateSize: index => items[index].group ? group : row,
        scrollToFn: elementScroll,
        observeElementRect,
        observeElementOffset,
        overscan: 4,
        onChange: schedule,
      });
      detach = virtual._didMount();
      virtual._willUpdate();
    }
    draw();
  }

  function row(index: number) {
    return rows.get(positions[index]);
  }

  function reveal(index: number) {
    if (virtual) {
      virtual.scrollToIndex(positions[index], { align: 'auto' });
      draw();
    } else row(index)?.scrollIntoView?.({ block: 'nearest' });
  }

  return { reset, row, reveal, clear };
}
