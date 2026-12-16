/** Attaches context menu handling to a region and scopes it to that host. */

import { mountElement } from './control';
import { openContextMenu, type ContextMenuEntry } from './contextMenu';
import type { SurfaceElevation } from './surfaceElevation';
import { bindLongPress } from './longPress';

export interface ContextMenuRegionSettings {
  label: string;
  text: string;
  items: readonly ContextMenuEntry[];
  elevation?: SurfaceElevation;
  longPressDelay?: number | false;
  collisionBoundary?: HTMLElement;
  onOpenChange?(open: boolean, trigger: 'pointer' | 'touch' | 'keyboard'): void;
}

export function createContextMenuRegion(host: HTMLElement, initial: ContextMenuRegionSettings) {
  return mountElement(host, 'div', (root) => {
    let settings = initial;
    let menu: ReturnType<typeof openContextMenu> | undefined;
    let trigger: 'pointer' | 'touch' | 'keyboard' = 'pointer';
    let lastTouch = -Infinity;
    root.className = 'ui-context-menu-region';
    root.tabIndex = 0;
    root.setAttribute('role', 'region');
    const menuSettings = (x: number, y: number) => ({
      x, y, label: settings.label, items: settings.items, elevation: settings.elevation,
      collisionBoundary: settings.collisionBoundary,
      onClose() { menu = undefined; settings.onOpenChange?.(false, trigger); },
    });
    let point: [number, number] = [0, 0];
    function open(x: number, y: number, source: typeof trigger) {
      const wasOpen = !!menu;
      menu?.dispose();
      root.focus({ preventScroll: true });
      point = [x, y];
      trigger = source;
      menu = openContextMenu(root, menuSettings(x, y));
      if (!wasOpen) settings.onOpenChange?.(true, source);
    }
    const longPress = bindLongPress(root, () => settings.longPressDelay ?? 500, event => {
      lastTouch = performance.now();
      open(event.clientX, event.clientY, 'touch');
    });
    root.oncontextmenu = event => {
      event.preventDefault();
      const pointerType = (event as PointerEvent).pointerType;
      if (pointerType === 'touch' || pointerType === 'pen' || (performance.now() - lastTouch < 1000 && event.button !== 2)) return;
      longPress.cancel();
      open(event.clientX, event.clientY, 'pointer');
    };
    root.onkeydown = event => {
      if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
      event.preventDefault();
      const bounds = root.getBoundingClientRect();
      open(bounds.left, bounds.bottom, 'keyboard');
    };
    function update(next: ContextMenuRegionSettings) {
      const menuChanged = settings.label !== next.label || settings.items !== next.items ||
        settings.elevation !== next.elevation || settings.collisionBoundary !== next.collisionBoundary;
      if (settings.longPressDelay !== next.longPressDelay) longPress.cancel();
      settings = next;
      root.textContent = next.text;
      root.setAttribute('aria-label', next.label);
      if (menuChanged) menu?.update(menuSettings(...point));
    }
    update(initial);
    return { update, dispose() { longPress.dispose(); menu?.dispose(); } };
  }, initial);
}
