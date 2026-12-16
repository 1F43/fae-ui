/** Manages value changes and pressed state for multi toggle. */

import { mountElement } from './control';
import { bindRovingButtons } from './rovingButtons';

export interface MultiToggleSettings {
  ariaLabel: string;
  color?: string;
  keyboardNavigation?: boolean;
  options: readonly { value: string; label: string; color?: string; disabled?: boolean }[];
  value: readonly string[];
  onChange(value: string[]): void;
}

export function createMultiToggle(host: HTMLElement, initial: MultiToggleSettings) {
  return mountElement(host, 'div', (root) => {
    const doc = root.ownerDocument;
    root.className = 'ui-multi-toggle';
    root.setAttribute('role', 'group');
    let settings = initial;
    const buttons = new Map<string, HTMLButtonElement>();
    const roving = bindRovingButtons(root, () => Array.from(root.querySelectorAll(':scope > button')));
    function update(next: MultiToggleSettings) {
      settings = next;
      const selected = new Set(next.value);
      const keys = new Set(next.options.map(option => option.value));
      root.setAttribute('aria-label', next.ariaLabel);
      if (next.color) root.style.setProperty('--multi-toggle-color', next.color);
      else root.style.removeProperty('--multi-toggle-color');
      for (const [key, button] of buttons) {
        if (keys.has(key)) continue;
        button.remove();
        buttons.delete(key);
      }
      next.options.forEach((option, index) => {
        const button = buttons.get(option.value) ?? doc.createElement('button');
        if (!buttons.has(option.value)) {
          button.type = 'button';
          button.onclick = () => {
            const value = new Set(settings.value);
            if (!value.delete(option.value)) value.add(option.value);
            settings.onChange([...value]);
          };
          buttons.set(option.value, button);
        }
        if (button !== root.children[index]) root.insertBefore(button, root.children[index] ?? null);
        button.textContent = option.label;
        button.disabled = !!option.disabled;
        button.setAttribute('aria-pressed', String(selected.has(option.value)));
        if (option.color) button.style.setProperty('--multi-toggle-color', option.color);
        else button.style.removeProperty('--multi-toggle-color');
      });
      roving.update(next.keyboardNavigation !== false, false, buttons.get(next.value[0]));
    }
    update(initial);
    return { update, dispose: roving.dispose };
  }, initial);
}
