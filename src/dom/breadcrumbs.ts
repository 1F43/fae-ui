/** Manages visibility for breadcrumbs. */

import { createMenu, type MenuSurface } from '@fae-suite/core/menu';
import { mountElement } from './control';
import { createDropdownChevron } from './dropdownChevron';
import { createIcon, type IconName } from './icon';
import { createTranslator } from '../localization/locale';
import type { Translator } from '../localization/locale';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: IconName;
  disabled?: boolean;
  onActivate?(): void;
}

export interface BreadcrumbsSettings {
  items: readonly BreadcrumbItem[];
  label?: string;
  overflowLabel?: string;
  collapseFrom?: 'start' | 'end';
  minVisibleItems?: number;
  maxVisibleItems?: number;
  className?: string;
  t?: Translator;
}

export function createBreadcrumbs(host: HTMLElement, initial: BreadcrumbsSettings) {
  return mountElement(host, 'nav', (root, settings) => {
    const doc = root.ownerDocument;
    const win = doc.defaultView!;
    const t = createTranslator();
    const list = root.appendChild(doc.createElement('ol'));
    const overflow = doc.createElement('li');
    const more = overflow.appendChild(doc.createElement('button'));
    const ellipsis = doc.createElement('span');
    ellipsis.setAttribute('aria-hidden', 'true');
    ellipsis.textContent = '…';
    more.append(ellipsis);
    more.type = 'button';
    more.className = 'ui-breadcrumb-link';
    more.setAttribute('aria-haspopup', 'menu');
    more.setAttribute('aria-expanded', 'false');
    let options = settings;
    let menu: MenuSurface | undefined;
    let hidden: readonly BreadcrumbItem[] = [];
    let items: HTMLLIElement[] = [];
    let frame: number | undefined;
    let lastWidth: number | undefined;

    function row(item: BreadcrumbItem, current: boolean) {
      const li = doc.createElement('li');
      const active = !item.disabled && (item.href || item.onActivate);
      const entry = doc.createElement(active ? item.href ? 'a' : 'button' : 'span');
      if (entry instanceof win.HTMLAnchorElement) entry.href = item.href!;
      if (entry instanceof win.HTMLButtonElement) entry.type = 'button';
      if (active) entry.onclick = () => item.onActivate?.();
      if (current) entry.setAttribute('aria-current', 'page');
      if (item.disabled) entry.setAttribute('aria-disabled', 'true');
      entry.className = 'ui-breadcrumb-link';
      if (item.icon) createIcon(entry, { name: item.icon });
      const label = entry.appendChild(doc.createElement('span'));
      label.className = 'ui-breadcrumb-label';
      label.textContent = item.label;
      li.append(entry, createDropdownChevron(doc, 'right'));
      return li;
    }

    function layout() {
      menu?.dismiss();
      const overflowFocused = doc.activeElement === more;
      const focused = items.find((item) => item.contains(doc.activeElement));
      const focusedLink = focused?.firstElementChild as HTMLElement | undefined;
      const direction = options.collapseFrom ?? 'start';
      const limit = Math.max(1, Math.trunc(options.maxVisibleItems ?? items.length));
      const minimum = Math.min(limit, Math.max(1, Math.trunc(options.minVisibleItems ?? 1)));
      // Removing the live list from flow can clamp a restored scroll position.
      const sample = doc.createElement('ol');
      sample.dataset.measuring = '';
      const copies = items.map(item => item.cloneNode(true) as HTMLLIElement);
      const extra = overflow.cloneNode(false) as HTMLLIElement;
      extra.append(more.cloneNode(true));
      sample.append(...copies, extra);
      root.append(sample);
      const widths = copies.map(item => item.getBoundingClientRect().width);
      const overflowWidth = extra.getBoundingClientRect().width;
      const width = root.clientWidth;
      sample.remove();
      const allWidth = widths.reduce((sum, size) => sum + size, 0);
      const count = Math.min(items.length, limit);
      let visible = count;
      let consumed = allWidth;
      const removalIndex = (removed: number) => direction === 'start' ? removed : items.length - 2 - removed;
      for (let removed = 0; removed < items.length - minimum; removed++) {
        const withOverflow = consumed + (removed ? overflowWidth : 0);
        if (items.length - removed <= count && (!width || withOverflow <= width)) break;
        consumed -= widths[removalIndex(removed)];
        visible = items.length - removed - 1;
      }
      const firstHidden = direction === 'start' ? 0 : visible - 1;
      const hiddenCount = items.length - visible;
      hidden = options.items.slice(firstHidden, firstHidden + hiddenCount);
      const next = hiddenCount
        ? [...items.slice(0, firstHidden), overflow, ...items.slice(firstHidden + hiddenCount)]
        : items;
      if (list.children.length === next.length && next.every((item, i) => list.children[i] === item)) return;
      list.replaceChildren(...next);
      if (focusedLink?.isConnected) focusedLink.focus({ preventScroll: true });
      else if (focused && hiddenCount) more.focus({ preventScroll: true });
      else if (overflowFocused && hiddenCount) more.focus({ preventScroll: true });
      else if (overflowFocused) list.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
    }

    more.onclick = () => {
      if (!hidden.length) return;
      if (!menu) {
        menu = createMenu(overflow);
        menu.element.addEventListener('toggle', () => {
          more.setAttribute('aria-expanded', String(menu?.element.matches(':popover-open') ?? false));
        });
      }
      if (menu.element.matches(':popover-open')) {
        menu.dismiss();
        return;
      }
      const bounds = more.getBoundingClientRect();
      const rtl = win.getComputedStyle(root).direction === 'rtl';
      const opened = menu.open(hidden.map((item, i) => ({
        id: String(i), label: item.label, disabled: item.disabled || !item.href && !item.onActivate,
        run() {
          item.onActivate?.();
          if (item.href) win.location.assign(item.href);
        },
      })), more.getAttribute('aria-label')!, rtl ? bounds.right : bounds.left, bounds.bottom, rtl);
      more.setAttribute('aria-expanded', String(opened));
    };
    more.onkeydown = (event) => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      more.click();
    };
    function schedule() {
      if (frame !== undefined) return;
      frame = win.requestAnimationFrame(() => {
        frame = undefined;
        layout();
      });
    }
    const observer = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(([entry]) => {
      if (lastWidth === entry.contentRect.width) return;
      lastWidth = entry.contentRect.width;
      schedule();
    }) : undefined;

    let renderedItems: BreadcrumbsSettings['items'] | undefined;
    function update(next: BreadcrumbsSettings) {
      const layoutChanged = renderedItems !== next.items || options.collapseFrom !== next.collapseFrom
        || options.minVisibleItems !== next.minVisibleItems || options.maxVisibleItems !== next.maxVisibleItems
        || options.className !== next.className || options.overflowLabel !== next.overflowLabel;
      options = next;
      root.className = ['ui-breadcrumbs', next.className].filter(Boolean).join(' ');
      const translate = next.t ?? t;
      root.setAttribute('aria-label', next.label ?? translate('Breadcrumbs'));
      more.setAttribute('aria-label', next.overflowLabel ?? translate('Show hidden breadcrumbs'));
      if (renderedItems !== next.items) {
        renderedItems = next.items;
        items = next.items.map((item, i) => row(item, i === next.items.length - 1));
      }
      if (layoutChanged) layout();
    }
    update(settings);
    observer?.observe(root);
    return {
      update,
      dispose() {
        observer?.disconnect();
        if (frame !== undefined) win.cancelAnimationFrame(frame);
        menu?.dispose();
      },
    };
  }, initial);
}
