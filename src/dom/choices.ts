/** Manages value changes and pressed state for choices. */

import { content } from './surfaces';
import { mountElement } from './control';
import { bindSelectionIndicator } from './selectionIndicator';
import { bindRovingButtons } from './rovingButtons';

export interface ChoiceOption<T extends string = string> {
  value: T;
  label: string | Node;
  ariaLabel?: string;
  tone?: 'neutral' | 'high' | 'medium' | 'low';
  disabled?: boolean;
}
export interface ChoiceSettings<T extends string = string> {
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange(value: T): void;
  className?: string;
  ariaLabel?: string;
  keyboardNavigation?: boolean;
}
function attachChoices<T extends string>(root: HTMLElement, initial: ChoiceSettings<T>, chips: boolean) {
  const buttons = new Map<T, HTMLButtonElement>();
  const indicator = bindSelectionIndicator(root);
  const roving = bindRovingButtons(root, () => Array.from(root.querySelectorAll(':scope > button')));
  let settings = initial;
  function update(next: ChoiceSettings<T>) {
    settings = next;
    root.className = ((chips ? 'app-filter-chips ' : 'app-mode-toggle ') + (next.className ?? '')).trim();
    root.setAttribute('role', 'group');
    if (next.ariaLabel !== undefined) root.setAttribute('aria-label', next.ariaLabel);
    else root.removeAttribute('aria-label');
    const seen = new Set<T>();
    for (const [index, option] of next.options.entries()) {
      seen.add(option.value);
      let button = buttons.get(option.value);
      if (!button) {
        button = root.ownerDocument.createElement('button');
        button.type = 'button';
        button.onclick = () => settings.onChange(option.value);
        buttons.set(option.value, button);
      }
      button.setAttribute('aria-pressed', String(option.value === next.value));
      button.disabled = !!option.disabled;
      if (option.ariaLabel) button.setAttribute('aria-label', option.ariaLabel);
      else button.removeAttribute('aria-label');
      if (chips) button.className = 'is-' + (option.tone ?? 'neutral');
      content(button, option.label);
      if (root.children[index] !== button) root.insertBefore(button, root.children[index] ?? null);
    }
    for (const [key, button] of buttons)
      if (!seen.has(key)) {
        button.remove();
        buttons.delete(key);
      }
    indicator.update(buttons.get(next.value));
    roving.update(next.keyboardNavigation ?? !chips, false, buttons.get(next.value));
  }
  update(initial);
  return {
    update,
    dispose() {
      indicator.dispose();
      roving.dispose();
      for (const button of buttons.values()) button.remove();
      buttons.clear();
    },
  };
}
export const attachModeToggle = <T extends string>(root: HTMLElement, settings: ChoiceSettings<T>) =>
  attachChoices(root, settings, false);
export const attachFilterChips = <T extends string>(root: HTMLElement, settings: ChoiceSettings<T>) =>
  attachChoices(root, settings, true);
export const createModeToggle = <T extends string>(host: HTMLElement, settings: ChoiceSettings<T>) =>
  mountElement(host, 'div', attachModeToggle<T>, settings);
export const createFilterSelector = <T extends string>(host: HTMLElement, settings: ChoiceSettings<T>) =>
  mountElement(host, 'div', attachFilterChips<T>, settings);
export const createFilterChips = createFilterSelector;
