/** Edits token segments and coordinates suggestions, navigation, and selection. */

import { ControllableValue } from '@fae-suite/core/state';
import { verticalIndex } from '@fae-suite/core/navigation';
import { createDomId } from '@fae-suite/core';
import { showAnchoredPopup } from './anchoredPopup';
import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';

export interface TokenFieldSegment {
  type: 'text' | 'token';
  text: string;
  id?: string;
}

export interface TokenFieldSuggestion {
  id: string;
  label: string;
  token?: TokenFieldSegment;
}

export interface TokenFieldSettings {
  label: string;
  value?: readonly TokenFieldSegment[];
  defaultValue?: readonly TokenFieldSegment[];
  onChange?(value: TokenFieldSegment[]): void;
  onSubmit?(value: TokenFieldSegment[]): void;
  tokenize?(text: string): readonly TokenFieldSegment[];
  getSuggestions?(textBeforeCaret: string): { query: string; items: readonly TokenFieldSuggestion[] } | undefined;
  renderToken?(token: TokenFieldSegment): SurfaceContent;
  allowsNewlines?: boolean;
  description?: SurfaceContent;
  errorMessage?: SurfaceContent;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  name?: string;
  className?: string;
}

type PositionedRange = { anchor: number; focus: number };

export function attachTokenField(root: HTMLDivElement, initial: TokenFieldSettings) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const events = new win.AbortController();
  const id = createDomId('ui-token-field');
  const label = doc.createElement('span');
  const input = doc.createElement('div');
  const description = doc.createElement('div');
  const error = doc.createElement('div');
  const formValue = doc.createElement('input');
  const popup = doc.createElement('div');
  const tokens = new WeakMap<Node, TokenFieldSegment>();
  let current: readonly TokenFieldSegment[] = [];
  let settings = initial;
  const stored = new ControllableValue<readonly TokenFieldSegment[]>(initial.defaultValue ?? []);
  let renderer: TokenFieldSettings['renderToken'];
  let composing = false;
  let view: ReturnType<typeof showAnchoredPopup> | undefined;
  let matches: ReturnType<NonNullable<TokenFieldSettings['getSuggestions']>>;
  let active = -1;
  label.id = id + '-label';
  description.id = id + '-description';
  description.className = 'ui-field-description';
  error.id = id + '-error';
  error.className = 'ui-field-error';
  input.className = 'ui-token-field__editor';
  input.setAttribute('role', 'textbox');
  input.setAttribute('aria-labelledby', label.id);
  formValue.type = 'hidden';
  popup.id = id + '-suggestions';
  popup.className = 'symbol-selector-dropdown ui-autocomplete-results app-combobox-options';
  popup.setAttribute('role', 'listbox');
  popup.setAttribute('aria-labelledby', label.id);
  root.append(label, input, description, error, formValue);

  function read(parent: Node): TokenFieldSegment[] {
    const result: TokenFieldSegment[] = [];
    function add(text: string) {
      if (!text) return;
      const previous = result[result.length - 1];
      if (previous?.type === 'text') previous.text += text;
      else result.push({ type: 'text', text });
    }
    function walk(node: Node) {
      const token = tokens.get(node);
      if (token) result.push(token);
      else if (node.nodeType === 3) add(node.textContent ?? '');
      else if ((node as Element).tagName === 'BR') {
        if (node.previousSibling || node.nextSibling) add('\n');
      } else {
        if (node !== parent && (node as Element).matches?.('div, p') && result.length) add('\n');
        for (const child of node.childNodes) walk(child);
      }
    }
    walk(parent);
    return result;
  }
  function plain(value: readonly TokenFieldSegment[]) { return value.map(segment => segment.text).join(''); }
  function length(node: Node): number {
    const token = tokens.get(node);
    if (token) return token.text.length;
    if (node.nodeType === 3) return node.textContent?.length ?? 0;
    if ((node as Element).tagName === 'BR') return node.nextSibling || node.previousSibling ? 1 : 0;
    return Array.from(node.childNodes).reduce((total, child) => total + length(child), 0);
  }
  function offset(node: Node, at: number) {
    let total = node.nodeType === 3 ? at : Array.from(node.childNodes).slice(0, at)
      .reduce((sum, child) => sum + length(child), 0);
    for (let parent = node.parentNode; node !== input && parent; parent = node.parentNode) {
      for (let previous = node.previousSibling; previous; previous = previous.previousSibling) total += length(previous);
      if (tokens.has(parent)) total = Math.min(total, length(parent));
      node = parent;
    }
    return total;
  }
  function selection(): PositionedRange | undefined {
    const selected = doc.getSelection();
    if (!selected?.anchorNode || !selected.focusNode ||
      !input.contains(selected.anchorNode) || !input.contains(selected.focusNode)) return;
    return { anchor: offset(selected.anchorNode, selected.anchorOffset), focus: offset(selected.focusNode, selected.focusOffset) };
  }
  function point(offset: number): [Node, number] {
    for (const [i, node] of Array.from(input.childNodes).entries()) {
      const size = length(node);
      if (offset <= size) return node.nodeType === 3 ? [node, offset] : [input, i + Number(offset > 0)];
      offset -= size;
    }
    return [input, input.childNodes.length];
  }
  function restore(range: PositionedRange) {
    doc.getSelection()?.setBaseAndExtent(...point(range.anchor), ...point(range.focus));
  }
  function equal(a: readonly TokenFieldSegment[], b: readonly TokenFieldSegment[]) {
    return a.length === b.length && a.every((segment, i) =>
      segment.type === b[i].type && segment.text === b[i].text && segment.id === b[i].id);
  }
  function draw(value: readonly TokenFieldSegment[], at?: PositionedRange) {
    input.replaceChildren(...value.map(segment => {
      if (segment.type === 'text') return doc.createTextNode(segment.text);
      const chip = doc.createElement('span');
      chip.className = 'ui-tag-chip';
      chip.contentEditable = 'false';
      const label = doc.createElement('span');
      label.className = 'ui-tag-label';
      content(label, settings.renderToken?.(segment) ?? segment.text);
      chip.append(label);
      tokens.set(chip, segment);
      return chip;
    }));
    if (at) restore(at);
  }
  function commit(value: TokenFieldSegment[], at: PositionedRange | undefined, redraw = false) {
    const changed = !equal(current, value);
    stored.set(value);
    current = value;
    if (redraw) draw(value, at);
    formValue.value = plain(value);
    if (changed) settings.onChange?.(value);
  }
  function readInput() {
    if (composing || settings.readOnly || settings.disabled) return;
    const value = read(input);
    const tokenize = settings.tokenize;
    const next = tokenize ? value.flatMap(segment => segment.type === 'text' ? tokenize(segment.text) : [segment]) : value;
    commit(next, selection(), !equal(next, value));
    paintSuggestions();
  }
  function closeSuggestions() {
    matches = undefined;
    active = -1;
    input.removeAttribute('aria-activedescendant');
    input.removeAttribute('aria-controls');
    if (settings.getSuggestions) input.setAttribute('aria-expanded', 'false');
    else input.removeAttribute('aria-expanded');
    view?.dispose();
    view = undefined;
  }
  function paintSuggestions() {
    const at = selection();
    if (settings.disabled || settings.readOnly || !at || at.anchor !== at.focus || !settings.getSuggestions) return closeSuggestions();
    const prefix = plain(current).slice(0, at.focus);
    matches = settings.getSuggestions(prefix);
    if (!matches?.items.length || !prefix.endsWith(matches.query)) return closeSuggestions();
    active = -1;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-controls', popup.id);
    input.setAttribute('aria-expanded', 'true');
    popup.replaceChildren(...matches.items.map((item, index) => {
      const option = doc.createElement('div');
      option.id = popup.id + '-' + index;
      option.className = 'symbol-item';
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.textContent = item.label;
      option.onpointerdown = event => event.preventDefault();
      option.onclick = () => choose(index);
      return option;
    }));
    if (!view) view = showAnchoredPopup(input, popup, () => ({ matchWidth: true }));
    else view.position();
  }
  function choose(index: number) {
    if (!matches || settings.disabled || settings.readOnly) return;
    const suggestion = matches.items[index];
    const at = selection();
    if (!suggestion || !at) return;
    const start = at.focus - matches.query.length;
    if (start < 0 || plain(current).slice(start, at.focus) !== matches.query) return;
    const token = suggestion.token ?? { type: 'token', text: suggestion.label, id: suggestion.id };
    const range = doc.createRange();
    range.setStart(...point(start));
    range.setEnd(...point(at.focus));
    range.deleteContents();
    const marker = doc.createElement('span');
    tokens.set(marker, token);
    range.insertNode(marker);
    const value = read(input);
    const caret = start + token.text.length;
    closeSuggestions();
    commit(value, { anchor: caret, focus: caret }, true);
  }
  function pasteText(text: string) {
    const selected = doc.getSelection();
    if (!selected?.rangeCount || !selection()) return;
    const range = selected.getRangeAt(0);
    range.deleteContents();
    const node = doc.createTextNode(settings.allowsNewlines ? text : text.replace(/[\r\n]+/g, ' '));
    range.insertNode(node);
    selected.collapse(node, node.length);
    readInput();
  }
  const listen = { signal: events.signal };
  input.addEventListener('input', readInput, listen);
  input.addEventListener('compositionstart', () => { composing = true; }, listen);
  input.addEventListener('compositionend', () => { composing = false; readInput(); }, listen);
  input.addEventListener('paste', event => {
    if (settings.disabled || settings.readOnly) return;
    const text = event.clipboardData?.getData('text/plain');
    if (text === undefined) return;
    event.preventDefault();
    pasteText(text);
  }, listen);
  input.addEventListener('beforeinput', event => {
    if (event.inputType === 'insertFromDrop' || (!settings.allowsNewlines && /^(insertParagraph|insertLineBreak)$/.test(event.inputType)))
      event.preventDefault();
  }, listen);
  input.addEventListener('blur', closeSuggestions, listen);
  input.addEventListener('click', paintSuggestions, listen);
  input.addEventListener('keyup', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') {
      paintSuggestions();
    }
  }, listen);
  input.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || composing || settings.readOnly || settings.disabled) return;
    if (matches?.items.length && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      const previous = popup.children[active];
      previous?.removeAttribute('data-active');
      previous?.setAttribute('aria-selected', 'false');
      active = verticalIndex(event.key, active, matches.items.length)!;
      popup.children[active].setAttribute('data-active', '');
      popup.children[active].setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', popup.children[active].id);
      popup.children[active].scrollIntoView?.({ block: 'nearest' });
    } else if (event.key === 'Escape' && view) {
      event.preventDefault();
      event.stopPropagation();
      closeSuggestions();
    } else if (event.key === 'Enter') {
      if (active >= 0) {
        event.preventDefault();
        choose(active);
      } else if (!settings.allowsNewlines || event.ctrlKey || event.metaKey) {
        event.preventDefault();
        settings.onSubmit?.([...current]);
      } else {
        event.preventDefault();
        pasteText('\n');
      }
    }
  }, listen);
  doc.addEventListener('reset', event => {
    if (event.target !== formValue.form) return;
    queueMicrotask(() => {
      if (event.defaultPrevented || events.signal.aborted) return;
      stored.set(settings.defaultValue ?? []);
      update(settings);
    });
  }, listen);
  function update(next: TokenFieldSettings) {
    const suggestionsChanged = settings.getSuggestions !== next.getSuggestions;
    settings = next;
    root.className = ['ui-token-field', next.className].filter(Boolean).join(' ');
    root.toggleAttribute('data-disabled', !!next.disabled);
    root.toggleAttribute('data-invalid', !!next.invalid);
    input.contentEditable = !next.disabled && !next.readOnly ? 'true' : 'false';
    input.tabIndex = next.disabled ? -1 : 0;
    input.setAttribute('role', next.getSuggestions ? 'combobox' : 'textbox');
    if (next.getSuggestions) {
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('aria-expanded', String(!!view));
    } else {
      input.removeAttribute('aria-autocomplete');
      input.removeAttribute('aria-expanded');
    }
    input.setAttribute('aria-multiline', String(!!next.allowsNewlines));
    input.setAttribute('aria-readonly', String(!!next.readOnly));
    input.setAttribute('aria-disabled', String(!!next.disabled));
    input.setAttribute('aria-invalid', String(!!next.invalid));
    input.dataset.placeholder = next.placeholder ?? '';
    if (next.placeholder) input.setAttribute('aria-placeholder', next.placeholder);
    else input.removeAttribute('aria-placeholder');
    label.textContent = next.label;
    content(description, next.description);
    content(error, next.errorMessage);
    description.hidden = next.description === undefined;
    error.hidden = !next.invalid || next.errorMessage === undefined;
    const ids = [!description.hidden && description.id, !error.hidden && error.id].filter(Boolean).join(' ');
    if (ids) input.setAttribute('aria-describedby', ids);
    else input.removeAttribute('aria-describedby');
    formValue.name = next.name ?? '';
    formValue.disabled = !!next.disabled;
    const value = stored.sync(next.value);
    const changed = !equal(value, current) || renderer !== next.renderToken;
    if (!composing && changed) {
      draw(value, selection());
      renderer = next.renderToken;
      current = value;
    }
    formValue.value = plain(current);
    if (next.disabled || next.readOnly || !next.getSuggestions) closeSuggestions();
    else if (view && !composing && (changed || suggestionsChanged)) paintSuggestions();
  }
  update(initial);
  return { update, dispose() { events.abort(); closeSuggestions(); root.replaceChildren(); } };
}

export function createTokenField(host: HTMLElement, settings: TokenFieldSettings) {
  return mountElement(host, 'div', attachTokenField, settings);
}
