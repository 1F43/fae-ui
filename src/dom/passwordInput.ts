/** Manages value changes and click actions for password input. */

import { applyInputAttributes, type InputAttributes } from './inputAttributes';
import { mountElement } from './control';
import { attachActionButton } from './actionButton';
import { createTranslator, type Translator } from '../localization/locale';
import { attachValidationTooltip } from './validationTooltip';

export interface PasswordInputSettings extends InputAttributes {
  value: string;
  label: string;
  onChange(value: string): void;
  autoComplete?: 'current-password' | 'new-password';
  t?: Translator;
  showLabel?: string;
  hideLabel?: string;
}

export function createPasswordInput(host: HTMLElement, initial: PasswordInputSettings) {
  return mountElement(host, 'div', (root) => {
    const doc = root.ownerDocument;
    const input = doc.createElement('input');
    const toggle = doc.createElement('button');
    const fallback = createTranslator(doc.documentElement.lang);
    root.className = 'ui-password';
    input.className = 'ui-field-input';
    input.type = 'password';
    root.append(input, toggle);
    let settings = initial;
    const validation = attachValidationTooltip(input);
    const visibility = attachActionButton(toggle, 'visibility', {});
    function updateVisibility() {
      const t = settings.t ?? fallback;
      const visible = input.type === 'text';
      const label = visible ? settings.hideLabel ?? t('Hide password') : settings.showLabel ?? t('Show password');
      visibility.update({
        active: visible,
        disabled: settings.disabled,
        label,
        tooltip: label,
        onClick() {
          const { selectionStart, selectionEnd, selectionDirection } = input;
          input.type = visible ? 'password' : 'text';
          input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
          updateVisibility();
        },
      });
    }
    input.oninput = () => settings.onChange(input.value);
    function update(next: PasswordInputSettings) {
      settings = next;
      input.setAttribute('aria-label', next.label);
      applyInputAttributes(input, next);
      input.autocomplete = next.autoComplete ?? 'current-password';
      if (input.value !== next.value) input.value = next.value;
      validation.update();
      updateVisibility();
    }
    update(initial);
    return { update, dispose() { validation.dispose(); visibility.dispose(); } };
  }, initial);
}
