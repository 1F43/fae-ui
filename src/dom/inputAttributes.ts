/** Defines input attributes fields for required, read only, and disabled. */

export interface InputAttributes {
  name?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
}

export function applyInputAttributes(input: HTMLInputElement | HTMLTextAreaElement, settings: InputAttributes) {
  if (settings.name === undefined) input.removeAttribute('name');
  else if (input.getAttribute('name') !== settings.name) input.name = settings.name;
  input.required = !!settings.required;
  input.readOnly = !!settings.readOnly;
  if (input.disabled !== !!settings.disabled) input.disabled = !!settings.disabled;
}
