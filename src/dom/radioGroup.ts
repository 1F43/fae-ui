/** Manages value changes for radio group. */

import { createDomId } from '@fae-suite/core';
import { mountElement } from './control';

export interface RadioGroupSettings {
  label: string;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  value: string;
  onChange(value: string): void;
  disabled?: boolean;
  name?: string;
  required?: boolean;
  orientation?: 'vertical' | 'horizontal';
}
export function createRadioGroup(host: HTMLElement, initial: RadioGroupSettings) {
  return mountElement(
    host,
    'fieldset',
    (root, settings) => {
      const doc = root.ownerDocument,
        legend = doc.createElement('legend'),
        choices = doc.createElement('div'),
        name = createDomId('ui-radio');
      root.className = 'ui-radio-group';
      choices.className = 'ui-radio-options';
      root.append(legend, choices);
      const rows = new Map<string, HTMLLabelElement>();
      function update(next: RadioGroupSettings) {
        settings = next;
        root.disabled = !!next.disabled;
        root.dataset.orientation = next.orientation ?? 'vertical';
        legend.textContent = next.label;
        const seen = new Set<string>();
        next.options.forEach((option, i) => {
          seen.add(option.value);
          let row = rows.get(option.value);
          if (!row) {
            row = doc.createElement('label');
            const input = doc.createElement('input');
            input.type = 'radio';
            input.value = option.value;
            input.onchange = () => {
              if (input.checked) settings.onChange(input.value);
            };
            row.append(input, doc.createElement('span'));
            rows.set(option.value, row);
          }
          const input = row.firstElementChild as HTMLInputElement;
          input.name = next.name || name;
          input.required = !!next.required && !option.disabled;
          input.checked = option.value === next.value;
          input.disabled = !!option.disabled;
          row.lastElementChild!.textContent = option.label;
          if (choices.children[i] !== row) choices.insertBefore(row, choices.children[i] ?? null);
        });
        for (const [id, row] of rows)
          if (!seen.has(id)) {
            row.remove();
            rows.delete(id);
          }
      }
      update(settings);
      return {
        update,
        dispose() {
          rows.clear();
        },
      };
    },
    initial,
  );
}
