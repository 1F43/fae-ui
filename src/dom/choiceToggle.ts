/** Manages value changes and pressed state for choice toggle. */

import { mountElement } from './control';
import { bindSelectionIndicator } from './selectionIndicator';
import { bindRovingButtons } from './rovingButtons';

export interface ChoiceToggleOption<T extends string = string> {
  value: T;
  label: string;
  activeColor?: string;
  disabled?: boolean;
}
export interface ChoiceToggleSettings<T extends string = string> {
  value: T;
  options: readonly [ChoiceToggleOption<T>, ChoiceToggleOption<T>];
  onChange(value: T): void;
  height?: number | string;
  borderRadius?: number | string;
  fontSize?: string;
  className?: string;
  ariaLabel?: string;
  keyboardNavigation?: boolean;
}
export function attachChoiceToggle<T extends string>(root: HTMLElement, initial: ChoiceToggleSettings<T>) {
  const doc = root.ownerDocument;
  root.setAttribute('role', 'group');
  const buttons = [doc.createElement('button'), doc.createElement('button')];
  root.append(...buttons);
  const indicator = bindSelectionIndicator(root);
  const roving = bindRovingButtons(root, () => buttons);
  let options = initial;
  buttons.forEach((btn, i) => {
    btn.type = 'button';
    btn.onclick = () => {
      const item = options.options[i];
      if (!item.disabled) options.onChange(item.value);
    };
  });
  const length = (v: number | string) => (typeof v === 'number' ? v + 'px' : v);
  function update(next: ChoiceToggleSettings<T>) {
    options = next;
    root.className = ('ui-choice-toggle ui-segmented-toggle ' + (next.className ?? '')).trim();
    if (next.ariaLabel !== undefined) root.setAttribute('aria-label', next.ariaLabel);
    else root.removeAttribute('aria-label');
    if (next.height === undefined) root.style.removeProperty('--segmented-height');
    else root.style.setProperty('--segmented-height', length(next.height));
    if (next.borderRadius === undefined) root.style.removeProperty('--segmented-radius');
    else root.style.setProperty('--segmented-radius', length(next.borderRadius));
    if (next.fontSize === undefined) root.style.removeProperty('--segmented-font-size');
    else root.style.setProperty('--segmented-font-size', next.fontSize);
    const selected = next.options.findIndex((item) => item.value === next.value);
    const color = next.options[selected]?.activeColor;
    if (color) root.style.setProperty('--_choice-custom-color', color);
    else root.style.removeProperty('--_choice-custom-color');
    root.toggleAttribute('data-custom-color', !!color);
    next.options.forEach((item, i) => {
      buttons[i].textContent = item.label;
      buttons[i].disabled = !!item.disabled;
      buttons[i].setAttribute('aria-pressed', String(item.value === next.value));
    });
    indicator.update(buttons[selected]);
    roving.update(next.keyboardNavigation !== false, false, buttons[selected]);
  }
  update(initial);
  return {
    update,
    dispose() {
      buttons.forEach((b) => b.remove());
      indicator.dispose();
      roving.dispose();
    },
  };
}
export const createChoiceToggle = <T extends string>(host: HTMLElement, settings: ChoiceToggleSettings<T>) =>
  mountElement(host, 'div', attachChoiceToggle<T>, settings);
