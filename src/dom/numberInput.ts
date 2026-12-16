/** Manages value changes for number input. */

import { mountElement } from './control';
import { applyInputAttributes, type InputAttributes } from './inputAttributes';
import { createNumberStepper, nextStepValue } from './numberStepper';
import { createTranslator, type Translator } from '../localization/locale';

export interface NumberInputSettings extends InputAttributes {
  value: number | string;
  onChange: (value: number) => void;
  /** Receives a neutral draft with a period decimal separator, regardless of display locale. */
  onTextChange?: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  variant?: 'inline' | 'default';
  autoFocus?: boolean;
  inputMode?: 'numeric' | 'decimal';
  unit?: string;
  /** Defaults to hover. Use focus to step only while editing, or false to disable. */
  wheelStep?: boolean | 'focus' | 'hover';
  onClear?(): void;
  onBlur?(): void;
  onKeyDown?(event: KeyboardEvent, field: HTMLInputElement): void;
  className?: string;
  locale?: string;
  formatOptions?: Intl.NumberFormatOptions;
  t?: Translator;
  ariaLabel?: string;
}

function parseNumericText(value: number | string): number | undefined {
  const parsed = typeof value === 'number' ? value : value.trim() === '' ? Number.NaN : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

const decimalFormats = new Map<string, {
  separator: string;
  group: string;
  minus: string;
  digits: [string, string][];
  literals: string[];
}>();

function decimalFormat(locale: string, numberingSystem?: string) {
  const key = locale + ':' + (numberingSystem ?? '');
  const cached = decimalFormats.get(key);
  if (cached) return cached;
  const formatter = new Intl.NumberFormat(locale, { numberingSystem });
  const parts = formatter.formatToParts(-12345.6);
  const digits: [string, string][] = [];
  for (let number = 0; number < 10; number++) {
    const localized = formatter.format(number);
    if (localized !== String(number)) digits.push([localized, String(number)]);
  }
  const format = {
    separator: parts.find(part => part.type === 'decimal')?.value ?? '.',
    group: parts.find(part => part.type === 'group')?.value ?? ',',
    minus: parts.find(part => part.type === 'minusSign')?.value ?? '-',
    literals: parts.filter(part => part.type === 'literal').map(part => part.value),
    digits,
  };
  if (decimalFormats.size >= 32) decimalFormats.delete(decimalFormats.keys().next().value!);
  decimalFormats.set(key, format);
  return format;
}

export function attachNumberInput(root: HTMLElement, initial: NumberInputSettings) {
  const doc = root.ownerDocument;
  const field = doc.createElement('input');
  field.type = 'text';
  field.inputMode = 'decimal';
  field.setAttribute('role', 'spinbutton');
  field.className = 'number-input-field';
  const steps = createNumberStepper(doc, (direction) => {
    field.focus({ preventScroll: true });
    stepBy(direction);
  });
  let unit: HTMLSpanElement | undefined;
  let options = initial;
  let draft: string | null = null;
  let editing = false;
  let composing = false;
  let formatted: Intl.NumberFormat | undefined;
  let formatOptions: Intl.NumberFormatOptions | undefined;
  let group = ',';
  let minus = '-';
  let decimalDigits: [string, string][] = [];
  let literals: string[] = [];
  let locale: string | undefined,
    separator = '.';
  let translate = createTranslator();
  const numeric = () => parseNumericText(options.value);
  const percent = () => options.formatOptions?.style === 'percent';
  function neutral(text: string) {
    for (const token of literals) if (token) text = text.split(token).join('');
    for (const [digit, value] of decimalDigits) text = text.split(digit).join(value);
    if (formatted && group !== separator) text = text.split(group).join('');
    return text.trim().split(minus).join('-').split(separator).join('.');
  }
  function display() {
    if (composing) return;
    const value = numeric();
    const neutralText = draft ?? (value !== undefined && percent() && editing
      ? String(Number((value * 100).toPrecision(15))) : String(options.value));
    const text = formatted && !editing && value !== undefined
      ? formatted.format(value)
      : neutralText.replace('.', separator);
    if (field.value !== text) field.value = text;
  }
  function stepBy(direction: number) {
    const step = options.step ?? 1,
      value = numeric() ?? 0;
    if (options.disabled || options.readOnly || !Number.isFinite(step)) return false;
    const result = nextStepValue(value, direction, step, options.min, options.max);
    if (!Number.isFinite(result) || result === value) return false;
    draft = null;
    display();
    options.onChange(result);
    return true;
  }
  root.append(field, steps.element);
  function input() {
    const next = neutral(field.value);
    if (!options.disabled && !options.readOnly && /^-?$|^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d*)?$/.test(next)) {
      const number = parseNumericText(next);
      const value = number !== undefined && percent() ? number / 100 : number;
      if (options.onTextChange) {
        if (formatted) draft = next;
        options.onTextChange(percent() && value !== undefined ? String(value) : next);
      }
      else {
        draft = next;
        if (value !== undefined) options.onChange(value);
        else if (next === '') options.onClear?.();
      }
    }
    display();
  }
  let lastInput: string | undefined;
  field.oninput = () => {
    if (composing) return;
    input();
    lastInput = field.value;
  };
  const startComposition = () => { composing = true; };
  const endComposition = () => { composing = false; input(); lastInput = field.value; };
  field.addEventListener('compositionstart', startComposition);
  field.addEventListener('compositionend', endComposition);
  field.onfocus = () => { editing = true; if (formatted) display(); };
  field.onchange = () => {
    if (field.value !== lastInput) input();
    lastInput = undefined;
  };
  field.onblur = () => {
    editing = false;
    draft = null;
    lastInput = undefined;
    display();
    options.onBlur?.();
  };
  field.onkeydown = (event) => {
    options.onKeyDown?.(event, field);
    if (!options.readOnly && !event.defaultPrevented && !event.isComposing && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      stepBy(event.key === 'ArrowUp' ? 1 : -1);
    }
  };
  function wheel(event: WheelEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    if (options.wheelStep === 'focus' && doc.activeElement !== field) return;
    if (!stepBy(event.deltaY < 0 ? 1 : -1)) return;
    event.preventDefault();
    event.stopPropagation();
  }
  let wheelEnabled = false;
  function update(next: NumberInputSettings) {
    if (draft !== null) {
      const parsed = parseNumericText(draft);
      const draftValue = percent() && parsed !== undefined ? parsed / 100 : parsed;
      const changedMode = !!options.onTextChange !== !!next.onTextChange;
      const replaced = !Object.is(next.value, options.value) && draftValue !== parseNumericText(next.value);
      if (changedMode || replaced || next.readOnly) draft = null;
    }
    options = next;
    if (locale !== (next.locale ?? 'en') || formatOptions !== next.formatOptions) {
      locale = next.locale ?? 'en';
      formatOptions = next.formatOptions;
      if (formatOptions) {
        try { formatted = new Intl.NumberFormat(locale, formatOptions); }
        catch { formatted = undefined; }
      } else formatted = undefined;
      const numberingSystem = formatted?.resolvedOptions().numberingSystem;
      const decimals = decimalFormat(locale, numberingSystem);
      ({ separator, group, minus, digits: decimalDigits } = decimals);
      literals = formatted?.formatToParts(-12345.67)
        .filter(part => ['literal', 'currency', 'percentSign', 'unit'].includes(part.type))
        .map(part => part.value) ?? decimals.literals;
      translate = createTranslator(locale);
    }
    const t = next.t ?? translate,
      value = numeric();
    root.className = ('number-input-wrapper number-input-control ' + (next.className ?? '')).trim();
    const enableWheel = !next.readOnly && next.wheelStep !== false;
    if (wheelEnabled !== enableWheel) {
      wheelEnabled = enableWheel;
      if (wheelEnabled) root.addEventListener('wheel', wheel, { passive: false });
      else root.removeEventListener('wheel', wheel);
    }
    root.classList.toggle('number-input-control--inline', next.variant === 'inline');
    if (next.unit) {
      if (!unit) {
        unit = doc.createElement('span');
        unit.className = 'number-input-unit';
        steps.element.before(unit);
      }
      if (unit.textContent !== next.unit) unit.textContent = next.unit;
    } else if (unit) {
      unit.remove();
      unit = undefined;
    }
    field.inputMode = next.inputMode ?? 'decimal';
    field.lang = locale!;
    field.placeholder = next.placeholder ?? '';
    applyInputAttributes(field, next);
    if (formatted && value !== undefined) field.setAttribute('aria-valuetext', formatted.format(value));
    else field.removeAttribute('aria-valuetext');
    for (const [name, attr] of Object.entries({
      min: next.min,
      max: next.max,
      step: next.step ?? 1,
      'aria-valuemin': next.min,
      'aria-valuemax': next.max,
      'aria-valuenow': value,
      'aria-label': next.ariaLabel,
    })) {
      if (attr === undefined) field.removeAttribute(name);
      else field.setAttribute(name, String(attr));
    }
    const label = next.ariaLabel ?? t('value');
    steps.update(t, label, !!next.disabled || !!next.readOnly, value, next.min, next.max);
    display();
  }
  update(initial);
  if (initial.autoFocus) field.focus();
  return {
    update,
    dispose() {
      root.removeEventListener('wheel', wheel);
      field.onblur = null;
      field.onfocus = null;
      field.removeEventListener('compositionstart', startComposition);
      field.removeEventListener('compositionend', endComposition);
      field.oninput = null;
      field.onchange = null;
      field.onkeydown = null;
      unit?.remove();
      field.remove();
      steps.element.remove();
    },
  };
}

export function createNumberInput(host: HTMLElement, options: NumberInputSettings) {
  return mountElement(host, 'div', attachNumberInput, options);
}
