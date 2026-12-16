/** Shows validation messages near their control and refreshes them when the value changes. */

import { attachTooltip } from './tooltip';

export function attachValidationTooltip(field: HTMLInputElement | HTMLTextAreaElement) {
  let message: string | undefined;
  let priorAria: string | null | undefined;
  const tooltip = attachTooltip(field, () => message, 'validation');

  function clear() {
    if (message === undefined) return;
    message = undefined;
    delete field.dataset.validationWarning;
    if (priorAria === null) field.removeAttribute('aria-invalid');
    else if (priorAria !== undefined) field.setAttribute('aria-invalid', priorAria);
    priorAria = undefined;
    tooltip.hide();
  }

  function show() {
    if (!field.willValidate || !field.validationMessage) return;
    message = field.validationMessage;
    field.dataset.validationWarning = '';
    const aria = field.getAttribute('aria-invalid');
    if (aria !== 'true') {
      priorAria = aria;
      field.setAttribute('aria-invalid', 'true');
    }
    tooltip.show();
  }

  function validate(event: Event) {
    event.preventDefault();
    const firstInvalid = field.form && Array.from(field.form.elements).find(element =>
      'willValidate' in element && element.willValidate && element.matches(':invalid'));
    if (firstInvalid && firstInvalid !== field && field.ownerDocument.activeElement !== field) return;
    field.focus();
    show();
  }

  field.addEventListener('invalid', validate);
  field.addEventListener('input', clear);
  field.addEventListener('change', clear);
  return {
    show,
    update() {
      if (field.validity.valid || !field.willValidate) clear();
      else if (message !== undefined) {
        message = field.validationMessage;
        tooltip.update();
      }
    },
    dispose() {
      clear();
      tooltip.dispose();
      field.removeEventListener('invalid', validate);
      field.removeEventListener('input', clear);
      field.removeEventListener('change', clear);
    },
  };
}
