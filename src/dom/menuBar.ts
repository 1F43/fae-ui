/** Manages expanded state and dismissal for menu bar. */

import { mountElement } from './control';
import { openContextMenu, type ContextMenuEntry } from './contextMenu';

export interface MenuBarItem {
  label: string;
  items: readonly ContextMenuEntry[];
  disabled?: boolean;
}

export interface MenuBarSettings {
  ariaLabel: string;
  menus: readonly MenuBarItem[];
}

export function createMenuBar(host: HTMLElement, initial: MenuBarSettings) {
  return mountElement(host, 'div', (root) => {
    root.className = 'ui-menu-bar';
    root.setAttribute('role', 'menubar');
    const doc = root.ownerDocument;
    let settings = initial;
    let popup: ReturnType<typeof openContextMenu> | undefined;
    let open = -1;
    let focused = -1;

    const trigger = (index: number) => root.children[index] as HTMLButtonElement;
    function stop() {
      popup?.dispose();
      popup = undefined;
      if (open !== -1) trigger(open)?.setAttribute('aria-expanded', 'false');
      open = -1;
    }
    function focus(index: number) {
      if (focused !== -1 && trigger(focused)) trigger(focused).tabIndex = -1;
      trigger(index).tabIndex = 0;
      focused = index;
      trigger(index).focus({ preventScroll: true });
    }
    function show(index: number) {
      const item = settings.menus[index];
      if (!item || item.disabled) return;
      stop();
      focus(index);
      open = index;
      const button = trigger(index);
      button.setAttribute('aria-expanded', 'true');
      popup = openContextMenu(button, {
        items: item.items,
        label: item.label,
        side: 'bottom',
        onClose: stop,
        onNavigateMenu: direction => move(index, direction, true),
      });
    }
    function move(index: number, direction: -1 | 1, showMenu: boolean) {
      const count = settings.menus.length;
      for (let distance = 1; distance <= count; distance++) {
        const next = (index + count + distance * direction) % count;
        if (settings.menus[next].disabled) continue;
        if (showMenu) show(next);
        else focus(next);
        return true;
      }
      return false;
    }
    function update(next: MenuBarSettings) {
      const reopen = open;
      stop();
      settings = next;
      root.setAttribute('aria-label', next.ariaLabel);
      if (focused < 0 || !next.menus[focused] || next.menus[focused].disabled)
        focused = next.menus.findIndex(menu => !menu.disabled);
      next.menus.forEach((menu, index) => {
        const button = trigger(index) ?? root.appendChild(doc.createElement('button'));
        button.type = 'button';
        button.textContent = menu.label;
        button.disabled = !!menu.disabled;
        button.tabIndex = index === focused ? 0 : -1;
        button.setAttribute('role', 'menuitem');
        button.setAttribute('aria-haspopup', 'menu');
        button.setAttribute('aria-expanded', 'false');
        button.dataset.contextMenuTrigger = 'true';
        button.onclick = () => open === index ? stop() : show(index);
        button.onpointerenter = event => {
          if (event.pointerType !== 'touch' && open !== -1 && open !== index) show(index);
        };
        button.onkeydown = event => {
          if (event.isComposing || event.defaultPrevented) return;
          const rtl = doc.defaultView!.getComputedStyle(button).direction === 'rtl';
          switch (event.key) {
            case 'ArrowLeft': move(index, rtl ? 1 : -1, false); break;
            case 'ArrowRight': move(index, rtl ? -1 : 1, false); break;
            case 'ArrowDown':
            case 'ArrowUp':
              show(index);
              if (event.key === 'ArrowUp') popup?.focusLast();
              break;
            case 'Home':
            case 'End': move(event.key === 'Home' ? -1 : next.menus.length, event.key === 'Home' ? 1 : -1, false); break;
            default: return;
          }
          event.preventDefault();
        };
      });
      while (root.childElementCount > next.menus.length) root.lastElementChild?.remove();
      if (reopen !== -1) show(reopen);
    }
    update(initial);
    return { update, dispose: stop };
  }, initial);
}
