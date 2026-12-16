/** Manages click actions and keyboard navigation for toolbar dropdown. */

import { openToolbarPanel, type ToolbarPanelOptions } from './toolbarPanel';
import { attachTooltip } from './tooltip';
import { openContextMenu, type AnchoredContextMenuSettings } from './contextMenu';
import { createDropdownChevron, setChevronOpen } from './dropdownChevron';

export interface ToolbarDropdownSettings extends ToolbarPanelOptions, Partial<Pick<AnchoredContextMenuSettings, 'items'>> {
  toggleMode?: 'none' | 'icon' | 'body';
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?(next: boolean): void;
  toggleLabel?: string;
  arrowPosition?: 'top' | 'bottom' | 'left' | 'right';
  triggerClassName?: string;
  showTooltips?: boolean;
  icon?: Node | string;
  active?: boolean;
  hideTitle?: boolean;
  showChevron?: boolean;
  disabled?: boolean;
  className?: string;
  open?: boolean;
  controls?: string;
  popup?: 'dialog' | 'menu' | 'listbox';
  onOpenChange?(open: boolean): void;
}

export function attachDropdownTrigger(button: HTMLButtonElement, initial: ToolbarDropdownSettings) {
  const doc = button.ownerDocument;
  const title = doc.createElement('span');
  const status = doc.createElement('span');
  const arrow = createDropdownChevron(doc);
  title.className = 'ui-toolbar-dropdown__label';
  status.className = 'ui-toolbar-dropdown__status';
  status.setAttribute('aria-hidden', 'true');
  button.type = 'button';
  let settings = initial;
  let menu: ReturnType<typeof openContextMenu> | undefined;
  let expanded = false;
  let panel: ReturnType<typeof openToolbarPanel> | undefined;
  const tip = attachTooltip(button, () => !expanded && settings.showTooltips ? settings.label : undefined);
  button.dataset.contextMenuTrigger = 'true';

  function renderOpen(next: boolean) {
    expanded = next;
    button.classList.toggle('is-open', next);
    button.setAttribute('aria-expanded', String(next));
    if (next && settings.mountContent) {
      if (panel) panel.update(settings);
      else panel = openToolbarPanel(button, settings, () => change(false));
    } else {
      panel?.dispose();
      panel = undefined;
    }
    tip.update();
    if (panel) button.setAttribute('aria-controls', panel.id);
    else if (next && settings.controls) button.setAttribute('aria-controls', settings.controls);
    else button.removeAttribute('aria-controls');
    setChevronOpen(arrow, next);
    if (!next || !settings.items || settings.mountContent) {
      menu?.dispose();
      menu = undefined;
    } else {
      const options = {
        items: settings.items, label: settings.label, side: settings.side ?? 'bottom',
        align: settings.align, maxHeight: settings.maxHeight, onClose: () => change(false),
      };
      if (menu) menu.update(options);
      else menu = openContextMenu(button.closest<HTMLElement>('.ui-toolbar-flyout') ?? button, options);
    }
  }

  function change(next: boolean) {
    if (settings.disabled || next === expanded) return;
    if (settings.open === undefined) renderOpen(next);
    settings.onOpenChange?.(next);
  }
  function click() { change(!expanded); }
  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' ||
      (event.key === 'ArrowRight' && settings.side === 'right') || (event.key === 'ArrowLeft' && settings.side === 'left')) {
      event.preventDefault();
      change(true);
    } else if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      change(false);
    }
  }

  let icon: Node | undefined;
  function update(next: ToolbarDropdownSettings) {
    settings = next;
    button.className = ['app-toolbar-button', 'ui-toolbar-dropdown', next.className].filter(Boolean).join(' ');
    arrow.dataset.direction = !next.side || next.side === 'bottom' ? 'down' : next.side;
    button.disabled = !!next.disabled || (!next.mountContent && next.items !== undefined && !next.items.length);
    button.setAttribute('aria-label', next.label);
    button.setAttribute('aria-haspopup', next.items && !next.mountContent ? 'menu' : next.popup ?? 'dialog');
    button.dataset.hideTitle = String(!!next.hideTitle);
    button.dataset.active = String(!!next.active);
    button.toggleAttribute('data-chevronless', next.showChevron === false);
    if (next.showChevron === false) arrow.remove();
    else if (arrow.parentNode !== button) button.append(arrow);
    if (title.textContent !== next.label) title.textContent = next.label;
    if (next.hideTitle) title.remove();
    else if (!title.parentNode) button.insertBefore(title, arrow.parentNode ? arrow : null);
    const lead = typeof next.icon === 'string' ? doc.createTextNode(next.icon)
      : next.icon ?? (next.active === undefined ? undefined : status);
    if (icon !== lead) {
      if (icon?.parentNode === button) button.removeChild(icon);
      icon = lead;
      if (icon) button.prepend(icon);
    }
    const wasOpen = expanded;
    renderOpen(!button.disabled && (next.open ?? expanded));
    if (button.disabled && wasOpen) next.onOpenChange?.(false);
  }
  button.addEventListener('click', click);
  button.addEventListener('keydown', keydown);
  update(initial);
  return { update, close: () => change(false), dispose() {
    tip.dispose();
    panel?.dispose();
    menu?.dispose();
    button.removeEventListener('click', click);
    button.removeEventListener('keydown', keydown);
    button.replaceChildren();
  } };
}
