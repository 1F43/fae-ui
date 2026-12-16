/** Manages value changes and expanded state for multi select. */

import { createTranslator, type Translator } from '../localization/locale';
import { createComboBox, type ComboBoxSettings } from './comboBox';
import type { ComboBoxOption } from './comboBoxOptions';
import { mountElement } from './control';
import { appendTokens, selectionLimit, type TokenSettings } from './tokenSelection';
import { CloseIcon } from './icons/navigation';
import { renderIcon } from './renderIcon';
export interface MultiSelectSettings extends TokenSettings {
  options: readonly ComboBoxOption[];
  closeOnSelect?: boolean;
  showSearch?: ComboBoxSettings['showSearch'];
  t?: Translator;
}
export function createMultiSelect(host: HTMLElement, initial: MultiSelectSettings) {
  return mountElement(
    host,
    'div',
    (root, settings) => {
      const doc = root.ownerDocument,
        chips = doc.createElement('div'),
        slot = doc.createElement('div');
      chips.className = 'ui-token-list';
      root.className = 'ui-field';
      root.setAttribute('role', 'group');
      root.append(chips, slot);
      const english = createTranslator();
      let picker: ReturnType<typeof createComboBox> | undefined;
      function update(next: MultiSelectSettings) {
        settings = next;
        root.setAttribute('aria-label', next.label);
        const atLimit = next.value.length >= selectionLimit(next);
        const selected = new Set(next.value),
          options = next.options;
        const labels = new Map(options.map((option) => [option.value, option.label]));
        const prior = doc.activeElement;
        const focus = Array.from(chips.children).indexOf(prior as Element);
        chips.replaceChildren(
          ...next.value.map((value) => {
            const tag = doc.createElement('button'),
              label = labels.get(value) ?? value;
            tag.type = 'button';
            tag.append(label, renderIcon(doc, CloseIcon({ size: 'var(--icon-size-small)' })));
            tag.disabled = !!next.disabled;
            tag.setAttribute('aria-label', (next.t ?? english)('Remove {value}', { value: label }));
            tag.onclick = () => settings.onChange(settings.value.filter((v) => v !== value));
            return tag;
          }),
        );
        const wasOpen = slot.querySelector('button[aria-expanded="true"]') !== null;
        const choice: ComboBoxSettings = {
          options: options.filter((option) => !selected.has(option.value)),
          value: '',
          disabled: next.disabled || atLimit,
          ariaLabel: next.label,
          t: next.t,
          placeholder: next.label,
          showSearch: next.showSearch,
          closeOnSelect: next.closeOnSelect,
          onChange: (value) => appendTokens(settings, [value]),
        };
        if (picker) picker.update(choice);
        else picker = createComboBox(slot, choice);
        if (atLimit && wasOpen && !next.disabled) (chips.lastElementChild as HTMLElement | null)?.focus();
        if (focus >= 0)
          (
            (chips.children[Math.min(focus, chips.childElementCount - 1)] as HTMLElement) ??
            slot.querySelector('button')
          )?.focus();
      }
      update(settings);
      return {
        update,
        dispose() {
          picker?.dispose();
        },
      };
    },
    initial,
  );
}
