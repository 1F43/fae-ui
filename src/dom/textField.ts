/** Mounts a text input and connects browser edits to the control value and validation. */

import { applyInputAttributes, type InputAttributes } from './inputAttributes';
import { createDomId } from '@fae-suite/core';
import { attachScrollArea } from './scrollArea';
import { mountElement } from './control';
import { attachTextAreaSize, type TextAreaSizeSettings } from './textAreaSize';
import { attachValidationTooltip } from './validationTooltip';

export interface TextFieldSettings extends InputAttributes {
  label: string;
  value: string;
  onChange(value: string): void;
  description?: string;
  error?: string;
  placeholder?: string;
}
export interface TextAreaSettings extends TextFieldSettings, TextAreaSizeSettings {}

function field(host: HTMLElement, initial: TextAreaSettings, multiline: boolean) {
  return mountElement(
    host,
    'div',
    (root, settings) => {
      const doc = root.ownerDocument;
      const label = doc.createElement('label'),
        frame = doc.createElement('div');
      const input = multiline ? doc.createElement('textarea') : doc.createElement('input');
      const help = doc.createElement('small');
      root.className = 'ui-field';
      frame.className = 'ui-field-scroll';
      input.className = 'ui-field-input';
      input.id = label.htmlFor = createDomId('ui-field');
      help.id = input.id + '-help';
      frame.append(input);
      root.append(label, frame, help);
      const stop = multiline ? attachScrollArea(frame, input) : undefined;
      const size = multiline ? attachTextAreaSize(input as HTMLTextAreaElement, frame) : undefined;
      const validation = attachValidationTooltip(input);
      input.oninput = () => {
        size?.queue();
        settings.onChange(input.value);
      };
      function update(next: TextAreaSettings) {
        settings = next;
        label.textContent = next.label;
        const valueChanged = input.value !== next.value;
        if (valueChanged) input.value = next.value;
        input.placeholder = next.placeholder ?? '';
        applyInputAttributes(input, next);
        size?.update(next, valueChanged);
        validation.update();
        if (next.error || input.hasAttribute('data-validation-warning')) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
        help.textContent = next.error || next.description || '';
        help.hidden = !help.textContent;
        help.toggleAttribute('data-error', !!next.error);
        if (help.hidden) input.removeAttribute('aria-describedby');
        else input.setAttribute('aria-describedby', help.id);
      }
      update(settings);
      return {
        update,
        dispose() {
          validation.dispose();
          size?.dispose();
          stop?.();
          input.oninput = null;
        },
      };
    },
    initial,
  );
}
export const createTextField = (host: HTMLElement, settings: TextFieldSettings) => field(host, settings, false);
export const createTextArea = (host: HTMLElement, settings: TextAreaSettings) => field(host, settings, true);
