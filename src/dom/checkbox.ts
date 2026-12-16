/** Manages click actions for checkbox. */

import { content } from './surfaces';
import { createCheckMark } from './checkMark';
import { createDomId } from '@fae-suite/core';
import { mountElement } from './control';

export interface CheckboxSettings {
  label?: string | Node;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
  id?: string;
  className?: string;
  ariaLabel?: string;
  'aria-description'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: 'true';
  onChange(value: boolean): void;
}
export function attachCheckbox(root: HTMLLabelElement, initial: CheckboxSettings) {
  const doc = root.ownerDocument;
  const defaultId = createDomId('ui-checkbox');
  const control = doc.createElement('span'),
    visual = doc.createElement('span'),
    text = doc.createElement('span');
  control.className = 'checkbox-control';
  visual.className = 'checkbox-visual';
  visual.setAttribute('aria-hidden', 'true');
  text.className = 'checkbox-label';
  const input = doc.createElement('input');
  input.className = 'checkbox-input';
  input.type = 'checkbox';
  visual.append(createCheckMark(doc, true));
  control.append(input, visual);
  root.append(control);
  let settings = initial;
  function update(next: CheckboxSettings) {
    settings = next;
    root.className = ['custom-checkbox-container', next.className, next.disabled && 'disabled']
      .filter(Boolean)
      .join(' ');
    input.id = next.id ?? defaultId;
    input.checked = next.checked;
    input.indeterminate = !!next.indeterminate;
    input.disabled = !!next.disabled;
    input.required = !!next.required && !next.readOnly;
    input.name = next.name ?? '';
    input.value = next.value ?? 'on';
    if (next.readOnly) input.setAttribute('aria-readonly', 'true');
    else input.removeAttribute('aria-readonly');
    input.setAttribute('aria-checked', next.indeterminate ? 'mixed' : String(next.checked));
    for (const [name, value] of [
      ['aria-label', next.ariaLabel],
      ['aria-description', next['aria-description']],
      ['aria-describedby', next['aria-describedby']],
      ['aria-invalid', next['aria-invalid']],
    ] as const) {
      if (value !== undefined) input.setAttribute(name, value);
      else input.removeAttribute(name);
    }
    if (next.label == null || next.label === '') text.remove();
    else {
      content(text, next.label);
      if (!text.parentNode) root.append(text);
    }
  }
  input.onchange = () => {
    if (!settings.disabled && !settings.readOnly) settings.onChange(input.checked);
    update(settings);
  };
  input.onclick = (event) => { if (settings.readOnly) event.preventDefault(); };
  update(initial);
  return {
    update,
    dispose() {
      input.onchange = input.onclick = null;
      control.remove();
      text.remove();
    },
  };
}
export function createCheckbox(host: HTMLElement, options: CheckboxSettings) {
  return mountElement(host, 'label', attachCheckbox, options);
}

export interface ToggleSwitchSettings {
  label?: string;
  checked: boolean;
  disabled?: boolean;
  name?: string;
  value?: string;
  onChange(value: boolean): void;
}
export function attachToggleSwitch(button: HTMLButtonElement, initial: ToggleSwitchSettings) {
  const knob = button.ownerDocument.createElement('span');
  knob.className = 'toggle-switch-knob';
  button.type = 'button';
  button.className = 'toggle-switch';
  button.append(knob);
  let options = initial;
  let formValue: HTMLInputElement | undefined;
  const click = () => {
    if (!options.disabled) options.onChange(!options.checked);
  };
  button.addEventListener('click', click);
  function update(next: ToggleSwitchSettings) {
    options = next;
    button.disabled = !!next.disabled;
    if (next.label != null) button.setAttribute('aria-label', next.label);
    else button.removeAttribute('aria-label');
    button.setAttribute('aria-pressed', String(next.checked));
    if (next.name) {
      if (!formValue) {
        formValue = button.ownerDocument.createElement('input');
        formValue.type = 'hidden';
      }
      if (button.nextElementSibling !== formValue) button.after(formValue);
      formValue.name = next.name;
      formValue.value = next.value ?? 'on';
      formValue.disabled = !!next.disabled || !next.checked;
    } else formValue?.remove();
  }
  update(initial);
  return {
    update,
    dispose() {
      button.removeEventListener('click', click);
      formValue?.remove();
      knob.remove();
    },
  };
}
export function createToggleSwitch(host: HTMLElement, options: ToggleSwitchSettings) {
  return mountElement(host, 'button', attachToggleSwitch, options);
}
