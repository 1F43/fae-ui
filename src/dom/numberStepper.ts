/** Provides next step value, decimal places, and precision for number stepper. */

import type { Translator } from '../localization/locale';
import { ChevronDownIcon, ChevronUpIcon } from './icons/navigation';
import { renderIcon } from './renderIcon';

function decimalPlaces(value: number): number {
  const [coefficient, exponent = '0'] = String(value).split(/[eE]/);
  return Math.max(0, (coefficient.split('.')[1]?.length ?? 0) - Number(exponent));
}

export function nextStepValue(value: number, direction: number, step: number, min?: number, max?: number) {
  const precision = Math.max(decimalPlaces(value), decimalPlaces(step));
  const sum = value + direction * step;
  const rounded = precision <= 100 ? Number(sum.toFixed(precision)) : sum;
  return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, rounded));
}

export function createNumberStepper(doc: Document, stepBy: (direction: 1 | -1) => void) {
  const steps = doc.createElement('div');
  steps.className = 'number-input-control__steps';
  function button(direction: 1 | -1) {
    const el = doc.createElement('button');
    el.type = 'button';
    el.tabIndex = -1;
    const icon = direction > 0 ? ChevronUpIcon : ChevronDownIcon;
    el.append(renderIcon(doc, icon({})));
    el.onmousedown = (event) => event.preventDefault();
    el.onclick = (event) => {
      event.stopPropagation();
      stepBy(direction);
    };
    steps.append(el);
    return el;
  }
  const up = button(1),
    down = button(-1);
  function update(
    t: Translator,
    label: string,
    disabled: boolean,
    value: number | undefined,
    min?: number,
    max?: number,
  ) {
    up.setAttribute('aria-label', t('Increment {label}', { label }));
    down.setAttribute('aria-label', t('Decrement {label}', { label }));
    up.disabled = disabled || (max !== undefined && value !== undefined && value >= max);
    down.disabled = disabled || (min !== undefined && value !== undefined && value <= min);
  }
  return { element: steps, update };
}
