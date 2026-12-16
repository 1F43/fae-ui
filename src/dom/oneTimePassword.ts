/** Manages value changes and visibility for one time password. */

import { mountElement } from './control';
import { attachValidationTooltip } from './validationTooltip';

export interface OneTimePasswordSettings {
  value: string;
  onChange(value: string): void;
  onComplete?(value: string): void;
  label: string;
  length?: number;
  alphanumeric?: boolean;
  name?: string;
  disabled?: boolean;
  required?: boolean;
}

export function createOneTimePassword(host: HTMLElement, initial: OneTimePasswordSettings) {
  return mountElement(host, 'div', (root) => {
    const doc = root.ownerDocument;
    const input = doc.createElement('input');
    const slots = doc.createElement('div');
    root.className = 'ui-otp';
    input.className = 'ui-otp__input';
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'one-time-code';
    input.spellcheck = false;
    slots.className = 'ui-otp__slots';
    slots.setAttribute('aria-hidden', 'true');
    root.append(slots, input);
    const validation = attachValidationTooltip(input);
    let settings = initial;
    let length = 6;
    const normalize = (value: string) =>
      value.replace(settings.alphanumeric ? /[^A-Za-z0-9]/g : /[^0-9]/g, '').slice(0, length);

    function paint() {
      const value = input.value;
      const caret = input.selectionDirection === 'backward' ? input.selectionStart : input.selectionEnd;
      const cursor = Math.min(length - 1, caret ?? value.length);
      const focused = !input.disabled && input.matches(':focus');
      for (let index = 0; index < length; index++) {
        const slot = slots.children[index];
        const character = value[index] ?? '';
        if (slot.textContent !== character) slot.textContent = character;
        slot.toggleAttribute('data-active', focused && index === cursor);
      }
    }
    function commit() {
      const value = normalize(input.value);
      if (value !== input.value) {
        const cursor = normalize(input.value.slice(0, input.selectionStart ?? value.length)).length;
        input.value = value;
        input.setSelectionRange(cursor, cursor);
      }
      paint();
      if (value === settings.value) return;
      settings.onChange(value);
      if (value.length === length) settings.onComplete?.(value);
    }
    input.oninput = event => {
      if (!(event as InputEvent).isComposing) commit();
    };
    input.addEventListener('compositionend', commit);
    input.onpaste = event => {
      const text = event.clipboardData?.getData('text');
      if (text === undefined) return;
      event.preventDefault();
      const pasted = normalize(text);
      if (!pasted) return;
      if (pasted.length === length) input.value = pasted;
      else input.setRangeText(pasted, input.selectionStart!, input.selectionEnd!, 'end');
      commit();
    };
    input.onfocus = input.onblur = input.onkeyup = input.onselect = paint;
    input.addEventListener('selectionchange', paint);
    input.onpointerup = event => {
      const index = Array.from(slots.children).findIndex(slot => {
        const { left, right, top, bottom } = slot.getBoundingClientRect();
        return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
      });
      if (index !== -1) {
        const cursor = Math.min(index, input.value.length);
        input.setSelectionRange(cursor, cursor);
      }
      paint();
    };
    function update(next: OneTimePasswordSettings) {
      settings = next;
      length = Math.max(1, Math.min(32, Math.trunc(next.length ?? 6) || 6));
      if (slots.children.length !== length)
        slots.replaceChildren(...Array.from({ length }, () => doc.createElement('span')));
      input.maxLength = length;
      input.inputMode = next.alphanumeric ? 'text' : 'numeric';
      input.pattern = (next.alphanumeric ? '[A-Za-z0-9]' : '[0-9]') + '{' + length + '}';
      input.name = next.name ?? '';
      input.disabled = !!next.disabled;
      input.required = !!next.required;
      input.setAttribute('aria-label', next.label);
      const value = normalize(next.value);
      if (input.value !== value) input.value = value;
      validation.update();
      paint();
    }
    update(initial);
    return {
      update,
      dispose() {
        validation.dispose();
        input.removeEventListener('compositionend', commit);
        input.removeEventListener('selectionchange', paint);
      },
    };
  }, initial);
}
