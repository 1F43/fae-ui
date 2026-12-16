/** Connects toolbar actions to the flyout that presents their associated content. */

import { createCheckMark } from './checkMark';
import { mountElement } from './control';
import { attachDropdownTrigger, type ToolbarDropdownSettings } from './toolbarDropdown';
import { attachTooltip } from './tooltip';

export function attachToolbarFlyout(root: HTMLElement, initial: ToolbarDropdownSettings) {
  const doc = root.ownerDocument;
  const trigger = root.querySelector('button') ?? doc.createElement('button');
  const action = doc.createElement('button');
  const title = doc.createElement('span');
  const check = createCheckMark(doc);
  action.type = 'button';
  action.className = 'app-toolbar-button app-toggle-button ui-tool-flyout__action';
  title.className = 'ui-toolbar-dropdown__label';
  if (!trigger.parentElement) root.append(trigger);
  let settings = initial;
  let pressed = initial.defaultPressed ?? false;
  let dropdown: ReturnType<typeof attachDropdownTrigger> | undefined;
  let icon: Node | undefined;
  const tip = attachTooltip(action, () => settings.showTooltips ? settings.toggleLabel ?? settings.label : undefined);

  function toggle() {
    if (action.disabled) return;
    dropdown?.close();
    const next = !(settings.pressed ?? pressed);
    if (settings.pressed === undefined) {
      pressed = next;
      action.setAttribute('aria-pressed', String(next));
    }
    settings.onPressedChange?.(next);
  }
  action.addEventListener('click', toggle);
  function update(next: ToolbarDropdownSettings) {
    settings = next;
    const mode = next.toggleMode ?? 'none';
    const split = mode !== 'none';
    const edge = next.arrowPosition ?? 'right';
    root.className = ['ui-toolbar-flyout', split && next.className].filter(Boolean).join(' ');
    root.dataset.toggleMode = mode;
    root.dataset.arrowPosition = edge;
    root.dataset.contextMenuTrigger = 'true';
    if (split) {
      root.setAttribute('role', 'group');
      root.setAttribute('aria-label', next.label);
      if (edge === 'top' || edge === 'left') {
        if (root.lastChild !== action) root.append(action);
      } else if (root.firstChild !== action) root.prepend(action);
      action.disabled = !!next.disabled;
      action.setAttribute('aria-pressed', String(next.pressed ?? pressed));
      action.setAttribute('aria-label', next.toggleLabel ?? next.label);
      const caption = mode === 'body' && !next.hideTitle;
      if (caption) {
        if (title.textContent !== next.label) title.textContent = next.label;
        if (!title.parentElement) action.append(title);
      } else title.remove();
      const lead = typeof next.icon === 'string' ? doc.createTextNode(next.icon) : next.icon ?? (caption ? undefined : check);
      if (lead !== icon) {
        if (icon?.parentNode === action) action.removeChild(icon);
        icon = lead;
        if (lead) action.prepend(lead);
      }
      tip.update();
    } else {
      action.remove();
      action.replaceChildren();
      icon = undefined;
      tip.hide();
      root.removeAttribute('role');
      root.removeAttribute('aria-label');
    }
    const options: ToolbarDropdownSettings = {
      ...next,
      className: [!split && next.className, next.triggerClassName].filter(Boolean).join(' '),
      icon: split ? undefined : next.icon,
      active: split ? undefined : next.active,
      hideTitle: mode === 'body' || next.hideTitle,
      showChevron: split ? true : next.showChevron,
      side: next.side ?? next.arrowPosition ?? 'bottom',
    };
    if (dropdown) dropdown.update(options);
    else dropdown = attachDropdownTrigger(trigger, options);
  }
  update(initial);
  return { update, dispose() {
    dropdown?.dispose();
    tip.dispose();
    action.removeEventListener('click', toggle);
    action.remove();
  } };
}

export function createToolbarDropdown(host: HTMLElement, settings: ToolbarDropdownSettings) {
  return mountElement(host, 'div', attachToolbarFlyout, settings);
}
