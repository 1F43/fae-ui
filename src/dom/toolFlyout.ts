/** Mounts a flyout for selecting tools and calls back when the active tool changes. */

import { createDropdownChevron } from './dropdownChevron';
import { openContextMenu, type AnchoredContextMenuSettings, type ContextMenuEntry } from './contextMenu';
import { mountElement, type Control } from './control';
import { attachTooltip } from './tooltip';
import { createCheckMark } from './checkMark';

export interface ToolFlyoutPosition {
  x: number;
  y: number;
}
export function createToolFlyoutController(onChange: (position: ToolFlyoutPosition | null) => void) {
  let open = false;
  function close() {
    if (open) {
      open = false;
      onChange(null);
    }
  }
  function toggle(anchor: HTMLElement) {
    if (open) return close();
    const rect = anchor.getBoundingClientRect();
    open = true;
    onChange({ x: rect.right + 4, y: rect.bottom + 4 });
  }
  return {
    close,
    toggle,
    activate(anchor: HTMLElement, action?: () => void) {
      if (action) {
        close();
        action();
      } else toggle(anchor);
    },
  };
}

export type ToolFlyoutArrowPosition = 'right' | 'left' | 'top' | 'bottom';

export interface ToolFlyoutSettings {
  label: string;
  menuLabel: string;
  icon?: Node | string;
  active?: boolean;
  className?: string;
  menuClassName?: string;
  compact?: boolean;
  arrowPosition?: ToolFlyoutArrowPosition;
  items: readonly ContextMenuEntry[];
  onActivate?(): void;
  disabled?: boolean;
}

export interface SplitToggleSettings extends ToolFlyoutSettings {
  active: boolean;
}
export interface SplitButtonSettings extends ToolFlyoutSettings {
  active?: never;
}

export const createSplitToggle: (host: HTMLElement, settings: SplitToggleSettings) => Control<SplitToggleSettings> = createToolFlyout;
export const createSplitButton: (host: HTMLElement, settings: SplitButtonSettings) => Control<SplitButtonSettings> = createToolFlyout;

export function createToolFlyout(host: HTMLElement, initial: ToolFlyoutSettings) {
  return mountElement(
    host,
    'div',
    (root, settings) => {
      const doc = root.ownerDocument,
        primary = doc.createElement('button'),
        arrow = doc.createElement('button'),
        chevron = createDropdownChevron(doc),
        mark = createCheckMark(doc),
        caption = doc.createTextNode('');
      primary.type = arrow.type = 'button';
      primary.className = 'ui-tool-flyout__action';
      arrow.className = 'ui-tool-flyout__arrow';
      arrow.append(chevron);
      arrow.setAttribute('aria-haspopup', 'menu');
      root.dataset.contextMenuTrigger = 'true';
      root.append(primary, arrow);
      let menu: ReturnType<typeof openContextMenu> | undefined;
      let compact = false;
      const tips = [attachTooltip(primary, () => compact && !menu ? settings.label : undefined),
        attachTooltip(arrow, () => compact && !menu ? settings.menuLabel : undefined)];
      let openedWithPointer = false;
      const menuSettings = (): AnchoredContextMenuSettings => ({
        className: ['ui-tool-menu', settings.menuClassName].filter(Boolean).join(' '),
        initialFocus: openedWithPointer ? 'menu'
          : settings.items.some(item => item.active || item.checked !== undefined) ? 'selection' : undefined,
        animateClose: true,
        side: settings.arrowPosition ?? 'right',
        label: settings.menuLabel,
        items: settings.icon ? settings.items.map(item => item.icon && item.icon === settings.icon
          ? { ...item, icon: item.icon.cloneNode(true) } : item) : settings.items,
        onClose() { menu = undefined; syncExpanded(); },
      });

      function syncExpanded() {
        root.toggleAttribute('data-open', !!menu);
        arrow.setAttribute('aria-expanded', String(!!menu));
        if (settings.onActivate) {
          primary.removeAttribute('aria-haspopup');
          primary.removeAttribute('aria-expanded');
        } else {
          primary.setAttribute('aria-haspopup', 'menu');
          primary.setAttribute('aria-expanded', String(!!menu));
        }
      }

      function closeMenu() {
        menu?.close();
      }

      function toggleMenu(event: MouseEvent) {
        if (menu) closeMenu();
        else {
          openedWithPointer = event.detail > 0;
          for (const tip of tips) tip.hide();
          menu = openContextMenu(root, menuSettings());
          syncExpanded();
        }
      }

      primary.onclick = event => {
        if (!settings.onActivate) return toggleMenu(event);
        closeMenu();
        settings.onActivate();
      };
      arrow.onclick = toggleMenu;
      function update(next: ToolFlyoutSettings) {
        settings = next;
        const position = next.arrowPosition ?? 'right';
        if (root.dataset.arrowPosition !== position) {
          root.dataset.arrowPosition = position;
          chevron.dataset.direction = position === 'bottom' ? 'down' : position;
          if (position === 'left' || position === 'top') root.prepend(arrow);
          else if (root.lastElementChild !== arrow) root.append(arrow);
        }
        compact = !!next.compact && next.icon != null && (position === 'right' || position === 'left');
        root.className = [compact ? 'ui-compact-flyout' : 'ui-tool-flyout', next.className].filter(Boolean).join(' ');
        primary.classList.toggle('app-toolbar-button', compact);
        arrow.classList.toggle('app-toolbar-button', compact);
        const content = next.icon ?? next.label;
        const node = typeof content === 'string' ? caption : content;
        if (typeof content === 'string' && caption.data !== content) caption.data = content;
        if (primary.lastChild !== node) primary.replaceChildren(node);
        primary.toggleAttribute('data-icon', next.icon != null);
        if (next.active !== undefined && next.icon == null) {
          if (!mark.parentNode) primary.prepend(mark);
        } else mark.remove();
        primary.disabled = arrow.disabled = !!next.disabled;
        primary.setAttribute('aria-label', next.label);
        if (next.active === undefined) primary.removeAttribute('aria-pressed');
        else primary.setAttribute('aria-pressed', String(next.active));
        arrow.setAttribute('aria-label', next.menuLabel);
        syncExpanded();
        if (next.disabled) closeMenu();
        else menu?.update(menuSettings());
      }
      update(settings);
      return { update, dispose() {
        for (const tip of tips) tip.dispose();
        menu?.dispose();
      } };
    },
    initial,
  );
}
