/** Manages value changes and keyboard navigation for native number stepper. */

import { createTranslator } from '../localization/locale';
import { createNumberStepper, nextStepValue } from './numberStepper';

export function attachNativeNumberStepper(input: HTMLInputElement, initialLocale = 'en') {
  const doc = input.ownerDocument;
  let locale = initialLocale,
    t = createTranslator(locale);
  const optionalNumber = (raw: string) => (raw === '' ? undefined : Number(raw));
  function stepBy(direction: 1 | -1) {
    if (input.disabled || input.readOnly) return;
    input.focus({ preventScroll: true });
    const before = input.value;
    if (input.step === 'any') {
      input.value = String(
        nextStepValue(
          input.valueAsNumber || 0,
          direction,
          1,
          optionalNumber(input.min),
          optionalNumber(input.max),
        ),
      );
    } else if (direction === 1) input.stepUp();
    else input.stepDown();
    if (input.value !== before) input.dispatchEvent(new doc.defaultView!.Event('input', { bubbles: true }));
    refresh();
  }
  const steps = createNumberStepper(doc, stepBy);
  function refresh() {
    steps.update(
      t,
      input.getAttribute('aria-label') || t('value'),
      input.disabled || input.readOnly,
      input.valueAsNumber,
      optionalNumber(input.min),
      optionalNumber(input.max),
    );
  }
  function update(nextLocale = locale) {
    if (nextLocale !== locale) {
      locale = nextLocale;
      t = createTranslator(locale);
    }
    refresh();
  }
  input.dataset.uiNumberInput = '';
  input.after(steps.element);
  input.addEventListener('input', refresh);
  input.addEventListener('change', refresh);
  function keyboard(event: KeyboardEvent) {
    if (event.isComposing || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    stepBy(event.key === 'ArrowUp' ? 1 : -1);
  }
  input.addEventListener('keydown', keyboard);
  refresh();
  return {
    update,
    dispose() {
      input.removeEventListener('input', refresh);
      input.removeEventListener('change', refresh);
      input.removeEventListener('keydown', keyboard);
      delete input.dataset.uiNumberInput;
      steps.element.remove();
    },
  };
}
