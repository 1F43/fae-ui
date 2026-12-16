/** Manages pointer gestures and keyboard navigation for context menu. */

import { trackPopupPosition } from './popupPosition';
import { themePixels } from '@fae-suite/core';
import { createCheckMark } from './checkMark';
import { createDropdownChevron } from './dropdownChevron';
import { createDomId } from '@fae-suite/core';
import { focusMenuItem, type MenuItem } from '@fae-suite/core/menu';
import { attachOverlayScope, overlayHost } from '@fae-suite/core/overlay';
import { attachScrollArea } from './scrollArea';
import { createTranslator, type Translator } from '../localization/locale';
import { normalizeContextMenuItems } from './normalizeContextMenuItems';
import { transientOverlayLayer } from './overlayLayers';
import { attachTooltip } from './tooltip';
import { updateSeparator } from './separator';
import { placeAnchoredMenu, popupSize, type MenuSide, type MenuAlignment } from './contextMenuPlacement';
import { setSurfaceElevation, type SurfaceElevation } from './surfaceElevation';

export interface ContextMenuEntry<Icon = Node> {
  label?: string;
  icon?: Icon;
  active?: boolean;
  checked?: boolean;
  selectionRole?: 'checkbox' | 'radio';
  description?: string;
  shortcut?: string;
  closeOnSelect?: boolean;
  title?: string;
  action?(): void;
  danger?: boolean;
  disabled?: boolean;
  header?: boolean;
  separator?: boolean;
  onHover?(): void;
  onHoverEnd?(): void;
  submenu?: ContextMenuEntry<Icon>[];
  colorRow?: {
    colors: Array<{ color: string; title?: string }>;
    currentColor: string | null;
    onSelect(color: string | null): void;
  };
}
interface ContextMenuOptions {
  className?: string;
  initialFocus?: 'selection' | 'menu';
  animateClose?: boolean;
  items: readonly ContextMenuEntry[];
  elevation?: SurfaceElevation;
  label?: string;
  maxHeight?: number;
  collisionBoundary?: HTMLElement;
  align?: MenuAlignment;
  t?: Translator;
  onCloseRequest?(): void;
  onClose?(): void;
  onNavigateMenu?(direction: -1 | 1): boolean;
}

export interface ContextMenuSettings extends ContextMenuOptions {
  x: number;
  y: number;
  side?: never;
}

export interface AnchoredContextMenuSettings extends ContextMenuOptions {
  side: MenuSide;
}

type MenuSettings = ContextMenuSettings | AnchoredContextMenuSettings;
export function openContextMenu(anchor: HTMLElement, initial: MenuSettings) {
  const doc = anchor.ownerDocument,
    win = doc.defaultView!,
    tree = createDomId('ui-menu');
  const events = new win.AbortController(),
    previous = doc.activeElement as HTMLElement | null;
  let settings = initial,
    disposed = false;
  function close() {
    if (disposed) return;
    if (settings.onCloseRequest) return settings.onCloseRequest();
    const callback = settings.onClose;
    dispose(settings.animateClose);
    callback?.();
  }
  function dispose(animate = false) {
    if (disposed) return;
    disposed = true;
    events.abort();
    const focused = doc.activeElement;
    const restore =
      !focused ||
      focused === doc.body ||
      focused.closest('[data-context-menu-tree]')?.getAttribute('data-context-menu-tree') === tree;
    root.dispose(animate);
    if (restore && previous?.isConnected) previous.focus({ preventScroll: true });
  }
  const rtl = win.getComputedStyle(anchor).direction === 'rtl';
  type Placement = { x: number; y: number; fallbackX?: number; side?: never } | { side: MenuSide };
  function surface(
    opener: HTMLElement,
    depth: number,
    entries: readonly ContextMenuEntry[],
    position: () => Placement,
    back?: () => void,
    parentEnter?: () => void,
    parentLeave?: () => void,
  ) {
    const menu = doc.createElement('div'),
      frame = doc.createElement('div'),
      viewport = doc.createElement('div');
    menu.className = ['app-context-menu', !depth && settings.className].filter(Boolean).join(' ');
    menu.setAttribute('role', 'menu');
    if (rtl) menu.dir = 'rtl';
    menu.dataset.contextMenuTree = tree;
    menu.dataset.contextMenuDepth = String(depth);
    Object.assign(menu.style, {
      position: 'fixed',
      zIndex: depth ? `calc(${transientOverlayLayer} + ${depth})` : transientOverlayLayer,
      minWidth: !depth && settings.maxHeight !== undefined ? '0' : '',
    });
    frame.className = 'ui-context-menu-scroll ui-scroll-edge';
    viewport.className = 'ui-menu-entries';
    frame.append(viewport);
    menu.append(frame);
    overlayHost(opener).append(menu);
    const detach = attachOverlayScope(opener, menu),
      scroll = attachScrollArea(frame, viewport),
      tips: ReturnType<typeof attachTooltip>[] = [];
    let buttons: HTMLButtonElement[] = [],
      child: ReturnType<typeof surface> | undefined,
      childIndex = -1,
      timer: number | undefined;
    const cancel = () => win.clearTimeout(timer);
    function closeChild() {
      cancel();
      child?.dispose();
      child = undefined;
      buttons[childIndex]?.setAttribute('aria-expanded', 'false');
      childIndex = -1;
    }
    const schedule = () => {
      cancel();
      timer = win.setTimeout(closeChild, 150);
    };
    function place() {
      const style = win.getComputedStyle(menu);
      const inset = themePixels(style, '--overlay-edge-gap', 8);
      const boundary = settings.collisionBoundary?.getBoundingClientRect();
      const bounds = {
        left: Math.max(0, boundary?.left ?? 0), top: Math.max(0, boundary?.top ?? 0),
        right: Math.min(win.innerWidth, boundary?.right ?? win.innerWidth),
        bottom: Math.min(win.innerHeight, boundary?.bottom ?? win.innerHeight),
      };
      const height = Math.max(
        0,
        Math.min(depth ? Infinity : (settings.maxHeight ?? Infinity), bounds.bottom - bounds.top - 2 * inset),
      );
      viewport.style.maxHeight = height + 'px';
      frame.style.maxHeight = height + 'px';
      menu.style.maxWidth = Math.max(0, bounds.right - bounds.left - 2 * inset) + 'px';
      const placement = position();
      menu.toggleAttribute('data-anchored', placement.side !== undefined);
      const rect = popupSize(menu);
      if (placement.side !== undefined) {
        const gap = themePixels(style, '--anchored-menu-gap', 6);
        const { x, y, side } = placeAnchoredMenu(opener.getBoundingClientRect(), rect, win, placement.side,
          gap, win.getComputedStyle(opener).direction === 'rtl', settings.align, boundary && bounds, inset);
        menu.dataset.side = side;
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
      } else {
        delete menu.dataset.side;
        const { x, y, fallbackX } = placement;
        const preferLeft = rtl && fallbackX !== undefined && fallbackX - rect.width >= bounds.left;
        const left = preferLeft || x + rect.width > bounds.right ? (fallbackX ?? x) - rect.width : x;
        menu.style.left = Math.max(bounds.left, Math.min(bounds.right - rect.width, left)) + 'px';
        menu.style.top = Math.max(bounds.top, Math.min(y, bounds.bottom - rect.height)) + 'px';
      }
      child?.place();
    }
    let items = normalizeContextMenuItems(entries);
    function openChild(index: number) {
      cancel();
      const item = items[index];
      if (index === childIndex && child) return;
      closeChild();
      if (!item?.submenu?.length || item.disabled) return;
      childIndex = index;
      const trigger = buttons[index];
      trigger.setAttribute('aria-expanded', 'true');
      child = surface(
        trigger,
        depth + 1,
        item.submenu,
        () => {
          const box = menu.getBoundingClientRect();
          return { x: box.right + 5, fallbackX: box.left - 5, y: trigger.getBoundingClientRect().top };
        },
        () => {
          closeChild();
          trigger.focus();
        },
        cancel,
        schedule,
      );
    }
    function render(next: readonly ContextMenuEntry[]) {
      setSurfaceElevation(menu, settings.elevation);
      if (!depth) {
        if (settings.label) menu.setAttribute('aria-label', settings.label);
        else menu.removeAttribute('aria-label');
      }
      const focused = buttons.indexOf(doc.activeElement as HTMLButtonElement);
      const opened = childIndex;
      closeChild();
      for (const tip of tips) tip.dispose();
      tips.length = 0;
      viewport.replaceChildren();
      buttons = [];
      items = normalizeContextMenuItems(next);
      const reserve = items.some((item) => item.icon || item.checked !== undefined);
      function create(tag: string, cls: string) {
        const el = doc.createElement(tag);
        el.className = cls;
        return el;
      }
      items.forEach((item, i) => {
        if (item.separator || item.header) {
          const el = create('div', item.separator ? 'app-context-menu-separator' : 'app-context-menu-header');
          if (item.separator) updateSeparator(el, { className: 'app-context-menu-separator' });
          el.textContent = item.label ?? '';
          viewport.append(el);
          return;
        }
        if (item.colorRow) {
          const row = create('div', 'app-context-menu-color-row'),
            { colors, currentColor, onSelect } = item.colorRow;
          const colorButton = (color: string | null, title: string | undefined) => {
            const button = doc.createElement('button');
            button.type = 'button';
            if (color === null) {
              button.className = 'app-context-menu-unlink';
              button.textContent = (settings.t ?? english)('unlink');
            } else {
              button.className = 'app-color-picker-swatch app-link-color-swatch';
              button.setAttribute('aria-label', title ?? color);
              button.style.setProperty('--color-picker-value', color);
              Object.assign(button.style, {
                background: color,
                border:
                  color === currentColor ? 'var(--indicator-width) solid var(--text-primary)' : 'var(--indicator-width) solid transparent',
                outline: color === currentColor ? 'var(--indicator-width) solid ' + color : 'none',
              });
            }
            if (title) tips.push(attachTooltip(button, () => title));
            button.onclick = (e) => {
              e.stopPropagation();
              onSelect(color);
              close();
            };
            row.append(button);
          };
          colors.forEach(({ color, title }) => colorButton(color, title));
          if (currentColor) colorButton(null, (settings.t ?? english)('Unlink'));
          viewport.append(row);
          return;
        }
        const button = doc.createElement('button');
        button.type = 'button';
        buttons[i] = button;
        button.disabled = !!item.disabled;
        button.className = ['app-context-menu-item', item.active && 'is-active', item.danger && 'is-danger']
          .filter(Boolean)
          .join(' ');
        button.setAttribute('role', item.checked === undefined ? 'menuitem' :
          item.selectionRole === 'radio' ? 'menuitemradio' : 'menuitemcheckbox');
        if (item.checked !== undefined) button.setAttribute('aria-checked', String(item.checked));
        else if (item.active) button.setAttribute('aria-current', 'true');
        if (item.submenu) {
          button.setAttribute('aria-haspopup', 'menu');
          button.setAttribute('aria-expanded', 'false');
        }
        const content = create('span', 'app-context-menu-item__content'),
          label = create('span', 'app-context-menu-item__label');
        label.textContent = item.label ?? '';
        if (reserve) {
          const icon = create('span', 'app-context-menu-icon');
          icon.setAttribute('aria-hidden', 'true');
          if (item.icon) icon.append(item.icon);
          else if (item.checked) icon.append(createCheckMark(doc));
          content.append(icon);
        }
        content.append(label);
        if (item.description) {
          const description = create('span', 'ui-field-description');
          description.textContent = item.description;
          const text = create('span', 'app-context-menu-item__text');
          label.replaceWith(text);
          text.append(label, description);
          button.setAttribute('aria-label', item.label ?? '');
          button.setAttribute('aria-description', item.description);
        }
        button.append(content);
        if (item.shortcut) {
          const shortcut = create('kbd', 'app-context-menu-item__shortcut');
          shortcut.textContent = item.shortcut;
          shortcut.setAttribute('aria-hidden', 'true');
          button.append(shortcut);
        }
        if (item.submenu) {
          const arrow = create('span', 'app-context-menu-submenu-arrow');
          arrow.setAttribute('aria-hidden', 'true');
          arrow.append(createDropdownChevron(doc, rtl ? 'left' : 'right'));
          button.append(arrow);
        }
        if (item.title) tips.push(attachTooltip(button, () => item.title));
        button.onmouseenter = () => {
          openChild(i);
          item.onHover?.();
        };
        button.onmouseleave = () => {
          item.onHoverEnd?.();
          if (item.submenu) schedule();
        };
        button.onclick = (event) => {
          event.stopPropagation();
          if (item.disabled) return;
          if (item.submenu) {
            openChild(i);
            return;
          }
          item.action?.();
          if (item.closeOnSelect !== false) close();
        };
        viewport.append(button);
      });
      place();
      const selected = settings.initialFocus
        ? buttons.find((button, i) => button && !button.disabled && (items[i].active || items[i].checked))
        : undefined;
      const target = buttons[focused] && !buttons[focused].disabled ? buttons[focused]
        : settings.initialFocus === 'selection' ? selected : undefined;
      const first = depth || settings.initialFocus !== 'menu'
        ? buttons.find(button => button && !button.disabled)
        : undefined;
      const focusTarget = target ?? first ?? menu;
      focusTarget.focus({ preventScroll: true });
      if (selected && (focusTarget === selected || focusTarget === menu)) {
        const row = selected.getBoundingClientRect(), bounds = viewport.getBoundingClientRect();
        if (row.bottom > bounds.bottom) viewport.scrollTop += row.bottom - bounds.bottom;
      }
      if (opened >= 0) openChild(opened);
    }
    menu.onmouseenter = () => {
      cancel();
      parentEnter?.();
    };
    menu.tabIndex = -1;
    menu.onmouseleave = () => parentLeave?.();
    menu.onkeydown = (event) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.key === 'Tab') {
        close();
        return;
      }
      if (event.key === 'Escape') (back ?? close)();
      else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') && back) back();
      else if (
        event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') &&
        items[buttons.indexOf(doc.activeElement as HTMLButtonElement)]?.submenu
      )
        openChild(buttons.indexOf(doc.activeElement as HTMLButtonElement));
      else {
        const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
        const changedMenu = !depth && horizontal && settings.onNavigateMenu?.((event.key === 'ArrowLeft') !== rtl ? -1 : 1);
        if (!changedMenu && !focusMenuItem(event.key, buttons.filter(Boolean))) return;
      }
      event.preventDefault();
      event.stopPropagation();
    };
    const tracker = depth ? undefined : trackPopupPosition(opener, menu, place, {
      trackScroll: () => settings.side !== undefined,
    });
    const observer = depth && win.ResizeObserver ? new win.ResizeObserver(place) : undefined;
    observer?.observe(menu);
    render(entries);
    return {
      place,
      render,
      focusLast() {
        for (let i = buttons.length - 1; i >= 0; i--) {
          if (!buttons[i] || buttons[i].disabled) continue;
          buttons[i].focus({ preventScroll: true });
          break;
        }
      },
      dispose(animate = false) {
        closeChild();
        observer?.disconnect();
        tracker?.dispose();
        for (const tip of tips) tip.dispose();
        const remove = () => {
          scroll();
          detach();
          menu.remove();
        };
        if (!animate) return remove();
        menu.inert = true;
        menu.setAttribute('aria-hidden', 'true');
        menu.dataset.exiting = '';
        const exit = menu.getAnimations?.().find(a => 'animationName' in a && a.animationName === 'ui-popup-collapse');
        if (exit) void exit.finished.then(remove, remove);
        else remove();
      },
    };
  }
  const english = createTranslator();
  doc.dispatchEvent(new win.CustomEvent('app:context-menu-open', { detail: tree }));
  const root = surface(anchor, 0, settings.items, () => settings);
  doc.addEventListener(
    'app:context-menu-open',
    (event) => {
      if ((event as CustomEvent).detail !== tree) close();
    },
    { signal: events.signal },
  );
  doc.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Element;
      if (
        !target?.closest?.('[data-context-menu-trigger="true"]') &&
        target?.closest?.('[data-context-menu-tree]')?.getAttribute('data-context-menu-tree') !== tree
      )
        close();
    },
    { capture: true, signal: events.signal },
  );
  doc.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) close();
    },
    { signal: events.signal },
  );
  return {
    close,
    focusLast: root.focusLast,
    update(next: MenuSettings) {
      if (disposed) return;
      settings = next;
      root.render(next.items);
    },
    dispose: () => dispose(),
  };
}

export function commandMenuEntries(items: readonly MenuItem[], doc: Document): ContextMenuEntry[] {
  return items.map((item) => {
    if (item.type === 'separator') return { separator: true };
    if (item.type === 'heading') return { header: true, label: item.label };
    if (item.type === 'submenu')
      return { label: item.label, disabled: item.disabled, submenu: commandMenuEntries(item.items, doc) };
    return {
      label: item.label,
      disabled: item.disabled,
      checked: item.checked,
      danger: item.destructive,
      icon: item.icon?.(doc),
      action: item.run,
    };
  });
}

export function createCommandMenu(host: HTMLElement) {
  let active: ReturnType<typeof openContextMenu> | undefined;
  function dispose() {
    active?.dispose();
    active = undefined;
  }
  return {
    open(items: readonly MenuItem[], label: string, x: number, y: number) {
      dispose();
      active = openContextMenu(host, {
        items: commandMenuEntries(items, host.ownerDocument),
        label,
        x,
        y,
        onClose() {
          active = undefined;
        },
      });
    },
    dispose,
  };
}
