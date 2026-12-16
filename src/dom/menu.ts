/** Manages pointer gestures and pointer movement for menu. */

import { ControllableValue, selectKey } from '@fae-suite/core/state';
import { mountElement } from './control';
import { createDropdownChevron, setChevronOpen } from './dropdownChevron';
import { openContextMenu, type ContextMenuEntry } from './contextMenu';
import type { MenuSide, MenuAlignment } from './contextMenuPlacement';
import { content, type SurfaceContent } from './surfaces';
import { createTranslator, type Translator } from '../localization/locale';
import type { SurfaceElevation } from './surfaceElevation';

export interface MenuItem extends ContextMenuEntry {
  id?: string;
  submenu?: MenuItem[];
}
export interface MenuSettings {
  label: SurfaceContent;
  elevation?: SurfaceElevation;
  items: readonly MenuItem[];
  ariaLabel?: string;
  trigger?: 'press' | 'contextMenu' | 'longPress';
  side?: MenuSide;
  align?: MenuAlignment;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  maxHeight?: number;
  selectionMode?: 'none' | 'single' | 'multiple';
  selectedKeys?: readonly string[];
  defaultSelectedKeys?: readonly string[];
  onSelectionChange?(keys: string[]): void;
  onAction?(key: string): void;
  disallowEmptySelection?: boolean;
  emptyMessage?: string;
  showIndicator?: boolean;
  loading?: boolean;
  onLoadMore?(): void;
  className?: string;
  t?: Translator;
}

export function attachMenu(button: HTMLButtonElement, initial: MenuSettings) {
  const win = button.ownerDocument.defaultView!;
  const events = new win.AbortController();
  const english = createTranslator();
  const label = button.ownerDocument.createElement('span');
  const indicator = createDropdownChevron(button.ownerDocument);
  label.className = 'ui-menu-trigger__label';
  button.append(label, indicator);
  let settings = initial;
  const open = new ControllableValue(initial.defaultOpen ?? false);
  const selected = new ControllableValue<readonly string[]>(initial.defaultSelectedKeys ?? []);
  let popup: ReturnType<typeof openContextMenu> | undefined;
  let point: { x: number; y: number } | undefined;
  let timer: number | undefined;
  let touch: { id: number; x: number; y: number } | undefined;
  let suppressClick = false;
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'menu');
  button.dataset.contextMenuTrigger = 'true';

  function popupSettings() {
    const t = settings.t ?? english;
    const selectedKeys = new Set(selected.value);
    function prepare(item: MenuItem): ContextMenuEntry {
      const key = item.id;
      if (item.submenu) return { ...item, submenu: item.submenu.map(prepare) };
      if (key === undefined || item.header || item.separator || item.colorRow) return item;
      const mode = settings.selectionMode ?? 'none';
      return {
        ...item,
        checked: mode === 'none' ? item.checked : selectedKeys.has(key),
        selectionRole: mode === 'single' ? 'radio' : item.selectionRole,
        closeOnSelect: item.closeOnSelect ?? (mode !== 'multiple'),
        action() {
          if (mode !== 'none') {
            const keys = selectKey(selectedKeys, key, { multiple: mode === 'multiple', toggle: true });
            if (keys.size || !settings.disallowEmptySelection) {
              const next = [...keys];
              selected.set(next);
              settings.onSelectionChange?.(next);
              if (item.closeOnSelect === false || mode === 'multiple') popup?.update(popupSettings());
            }
          }
          item.action?.();
          settings.onAction?.(key);
        },
      };
    }
    const items = settings.items.length ? settings.items.map(prepare) : [{
      label: settings.loading ? t('Loading') : settings.emptyMessage ?? t('No options found'), header: true,
    }];
    if (settings.onLoadMore && !settings.loading) items.push({
      label: t('Load more'), closeOnSelect: false, action: () => settings.onLoadMore?.(),
    });
    return {
      items, label: settings.ariaLabel ?? label.textContent ?? undefined, maxHeight: settings.maxHeight,
      align: settings.align, elevation: settings.elevation, t,
      ...(point ?? { side: settings.side ?? 'bottom' }),
      onCloseRequest: () => request(false, point),
    };
  }
  function paintOpen() {
    button.setAttribute('aria-expanded', String(!!popup));
    setChevronOpen(indicator, !!popup);
  }
  function sync(desired = open.value) {
    if (desired && !settings.disabled && button.isConnected) {
      if (!popup) popup = openContextMenu(button, popupSettings());
      else popup.update(popupSettings());
    } else {
      popup?.dispose();
      popup = undefined;
    }
    paintOpen();
  }
  function request(next: boolean, at?: typeof point) {
    point = at;
    if (open.set(next)) sync(next);
    settings.onOpenChange?.(next);
  }
  button.onclick = (event) => {
    if (suppressClick) {
      event.preventDefault();
      suppressClick = false;
    } else if (settings.trigger === undefined || settings.trigger === 'press') request(!popup);
  };
  button.oncontextmenu = (event) => {
    if (settings.trigger !== 'contextMenu') return;
    event.preventDefault();
    if (event.button === 0 && popup) return;
    request(true, event.button === 2 ? { x: event.clientX, y: event.clientY } : undefined);
  };
  button.onkeydown = event => {
    const context = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
    const arrow = event.key === 'ArrowDown' || event.key === 'ArrowUp';
    const press = settings.trigger !== 'press' && settings.trigger !== undefined &&
      (event.key === 'Enter' || event.key === ' ');
    if (!(context || arrow || press) || event.defaultPrevented) return;
    event.preventDefault();
    request(!popup || context);
    if (event.key === 'ArrowUp') popup?.focusLast();
  };
  function cancelTouch() {
    win.clearTimeout(timer);
    touch = undefined;
  }
  button.addEventListener('pointerdown', event => {
    if (settings.trigger === undefined || settings.trigger === 'press' || event.pointerType === 'mouse') return;
    suppressClick = false;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    timer = win.setTimeout(() => {
      if (!touch) return;
      suppressClick = true;
      request(true, settings.trigger === 'contextMenu' ? { x: touch.x, y: touch.y } : undefined);
    }, 500);
  }, { signal: events.signal });
  button.addEventListener('pointermove', event => {
    if (touch?.id === event.pointerId && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 10) cancelTouch();
  }, { signal: events.signal });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    button.addEventListener(type, cancelTouch, { signal: events.signal });
  }

  function update(next: MenuSettings) {
    if (next.disabled || next.trigger !== settings.trigger) cancelTouch();
    settings = next;
    open.sync(next.open);
    selected.sync(next.selectedKeys);
    button.className = ['panel-button', 'ui-menu-trigger', next.className].filter(Boolean).join(' ');
    button.disabled = !!next.disabled;
    content(label, next.label);
    if (next.showIndicator ?? (next.trigger === 'press' || next.trigger === undefined)) {
      if (!indicator.parentNode) button.append(indicator);
    } else indicator.remove();
    if (next.ariaLabel) button.setAttribute('aria-label', next.ariaLabel);
    else button.removeAttribute('aria-label');
    sync();
  }
  update(initial);
  return { update, dispose() {
    cancelTouch();
    events.abort();
    popup?.dispose();
    button.onclick = button.onkeydown = button.oncontextmenu = null;
    button.replaceChildren();
  } };
}

export function createMenu(host: HTMLElement, settings: MenuSettings) {
  return mountElement(host, 'button', attachMenu, settings);
}
