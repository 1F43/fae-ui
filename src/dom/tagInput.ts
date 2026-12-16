/** Adds and removes tags and commits pending input when focus leaves the field. */

import { mountElement } from './control';
import { createIcon, type IconName } from './icon';
import { createTagRemoveButton } from './tagChip';
import { appendTokens, selectionLimit, type TokenSettings } from './tokenSelection';
import { createTranslator, type Translator } from '../localization/locale';

export interface TagInputSettings extends TokenSettings {
  placeholder?: string;
  inputValue?: string;
  onInputChange?(value: string): void;
  addOnBlur?: boolean;
  addOnPaste?: boolean;
  pasteDelimiter?: string | RegExp;
  readOnly?: boolean;
  invalid?: boolean;
  fill?: boolean;
  startIcon?: IconName;
  validateTag?(value: string): boolean;
  className?: string;
  t?: Translator;
}

export function createTagInput(host: HTMLElement, initial: TagInputSettings) {
  return mountElement(host, 'div', (root, settings) => {
    const doc = root.ownerDocument;
    const input = doc.createElement('input');
    const leading = doc.createElement('span');
    input.className = 'ui-tag-editor';
    leading.className = 'ui-tag-leading';
    root.append(leading, input);
    root.setAttribute('role', 'group');
    const english = createTranslator();
    const events = new doc.defaultView!.AbortController();
    const { signal } = events;
    const chips = new Map<string, HTMLSpanElement>();
    let icon: ReturnType<typeof createIcon> | undefined;
    let options = settings;
    let previousIcon: IconName | undefined;
    let composing = false;

    function setDraft(draft: string) {
      if (options.inputValue === undefined) input.value = draft;
      options.onInputChange?.(draft);
    }

    function add(values: readonly string[]) {
      if (options.readOnly || input.readOnly || input.disabled) return;
      const clean = values.map((value) => value.trim())
        .filter((value) => value && (options.validateTag?.(value) ?? true));
      if (clean.length) appendTokens(options, clean);
    }

    function remove(value: string) {
      if (options.readOnly || input.disabled) return;
      options.onChange(options.value.filter((item) => item !== value));
    }

    function commit() {
      if (!input.value.trim() || input.readOnly || input.disabled) return;
      if (options.validateTag && !options.validateTag(input.value.trim())) return;
      const draft = input.value;
      setDraft('');
      appendTokens(options, [draft.trim()]);
    }

    input.oninput = () => options.onInputChange?.(input.value);
    input.addEventListener('compositionstart', () => { composing = true; }, { signal });
    input.addEventListener('compositionend', () => { composing = false; }, { signal });
    input.onkeydown = (event) => {
      if (event.isComposing || composing) return;
      if (event.key === 'Enter' && input.value.trim() && !input.readOnly) {
        event.preventDefault();
        commit();
      } else if (event.key === 'Backspace' && !input.value && !options.readOnly) {
        const last = options.value[options.value.length - 1];
        if (last !== undefined) {
          event.preventDefault();
          remove(last);
        }
      }
    };
    input.onpaste = (event) => {
      if (options.addOnPaste === false || input.readOnly || input.disabled) return;
      const delimiter = options.pasteDelimiter || (options.addOnPaste ? /[,\r\n]+/ : undefined);
      const text = event.clipboardData?.getData('text/plain');
      if (!delimiter || !text) return;
      const values = text.split(delimiter);
      if (values.length < 2) return;
      event.preventDefault();
      add(values);
    };
    root.addEventListener('focusout', (event) => {
      if (options.addOnBlur && !composing && !root.contains(event.relatedTarget as Node | null)) commit();
    }, { signal });
    root.onclick = (event) => {
      if (event.target === root) input.focus();
    };

    function update(next: TagInputSettings) {
      options = next;
      root.className = ['ui-tag-input', next.className].filter(Boolean).join(' ');
      root.toggleAttribute('data-fill', next.fill !== false);
      root.toggleAttribute('data-disabled', !!next.disabled);
      root.toggleAttribute('data-invalid', !!next.invalid);
      root.setAttribute('aria-label', next.label);
      input.setAttribute('aria-label', next.label);
      if (next.invalid) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      input.placeholder = next.placeholder ?? '';
      input.disabled = !!next.disabled;
      input.readOnly = !!next.readOnly || next.value.length >= selectionLimit(next);
      if (!composing && next.inputValue !== undefined && input.value !== next.inputValue) input.value = next.inputValue;
      if (previousIcon !== next.startIcon) {
        icon?.dispose();
        icon = next.startIcon ? createIcon(leading, { name: next.startIcon }) : undefined;
        previousIcon = next.startIcon;
      }
      leading.hidden = !next.startIcon;
      const values = new Set(next.value);
      for (const [value, chip] of chips) {
        if (values.has(value)) continue;
        if (chip.contains(doc.activeElement)) input.focus({ preventScroll: true });
        chip.remove();
        chips.delete(value);
      }
      let before: ChildNode = leading;
      for (const value of values) {
        let chip = chips.get(value);
        if (!chip) {
          chip = doc.createElement('span');
          chip.className = 'ui-tag-chip';
          const text = chip.appendChild(doc.createElement('span'));
          text.className = 'ui-tag-label';
          text.textContent = value;
          const button = chip.appendChild(createTagRemoveButton(doc));
          button.onclick = () => remove(value);
          chips.set(value, chip);
        }
        const button = chip.lastElementChild as HTMLButtonElement;
        button.setAttribute('aria-label', (next.t ?? english)('Remove {value}', { value }));
        button.hidden = !!next.readOnly;
        button.disabled = !!next.disabled;
        if (before.nextSibling !== chip) before.after(chip);
        before = chip;
      }
    }

    update(settings);
    return { update, dispose() { events.abort(); icon?.dispose(); } };
  }, initial);
}
