/** Provides checkbox group item, checkbox group settings, and checkbox group for form. */

import { ControllableValue } from '@fae-suite/core/state';
import { createDomId } from '@fae-suite/core';
import { attachCheckbox } from './checkbox';
import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';
import { createTranslator, type Translator } from '../localization/locale';

type Validatable = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export interface FormSettings {
  content?: SurfaceContent;
  label?: string;
  name?: string;
  action?: string;
  method?: 'get' | 'post' | 'dialog';
  encType?: string;
  target?: string;
  autoComplete?: 'on' | 'off';
  validationBehavior?: 'native' | 'aria';
  validationErrors?: Readonly<Record<string, string | readonly string[]>>;
  className?: string;
  onSubmit?(data: FormData, event: SubmitEvent): void;
  onReset?(event: Event): void;
}

export function attachForm(form: HTMLFormElement, initial: FormSettings) {
  const doc = form.ownerDocument;
  let settings = initial;
  const summary = doc.createElement('ul');
  summary.className = 'ui-form-errors';
  summary.setAttribute('aria-live', 'polite');
  form.append(summary);
  const applied = new Map<Validatable, { message: string; previous: string; previousInvalid: string | null; id: string }>();
  function clear() {
    for (const [field, { message, previous, previousInvalid, id }] of applied) {
      if (field.validity.customError && field.validationMessage === message) field.setCustomValidity(previous);
      if (previousInvalid === null) field.removeAttribute('aria-invalid');
      else field.setAttribute('aria-invalid', previousInvalid);
      const ids = field.getAttribute('aria-describedby')?.split(/\s+/).filter(value => value !== id);
      if (ids?.length) field.setAttribute('aria-describedby', ids.join(' '));
      else field.removeAttribute('aria-describedby');
    }
    applied.clear();
  }
  function paintErrors() {
    clear();
    summary.replaceChildren();
    for (const [name, error] of Object.entries(settings.validationErrors ?? {})) {
      const message = typeof error === 'string' ? error : error.join(' ');
      if (!message) continue;
      const row = doc.createElement('li');
      row.id = createDomId('ui-form-error');
      row.textContent = message;
      summary.append(row);
      const fields = Array.from(form.elements).filter((field): field is Validatable =>
        'setCustomValidity' in field && 'name' in field && field.name === name &&
        (field as Validatable).willValidate);
      for (const field of fields) {
        const previous = field.validity.customError ? field.validationMessage : '';
        const previousInvalid = field.getAttribute('aria-invalid');
        field.setCustomValidity(message);
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), row.id].filter(Boolean).join(' '));
        applied.set(field, { message, previous, previousInvalid, id: row.id });
      }
    }
    summary.hidden = !summary.childElementCount;
  }
  form.onsubmit = (event) => {
    if (!settings.onSubmit || event.defaultPrevented) return;
    event.preventDefault();
    settings.onSubmit(new doc.defaultView!.FormData(form, event.submitter), event);
  };
  form.onreset = (event) => settings.onReset?.(event);
  const observer = new doc.defaultView!.MutationObserver(records => {
    if (settings.validationErrors && records.some(record => !summary.contains(record.target))) paintErrors();
  });
  observer.observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['name', 'disabled'] });

  let body: HTMLDivElement | undefined;
  function update(next: FormSettings) {
    settings = next;
    form.className = ['ui-form', next.className].filter(Boolean).join(' ');
    form.noValidate = next.validationBehavior === 'aria';
    for (const [name, value] of Object.entries({
      name: next.name, action: next.action, method: next.method, enctype: next.encType, target: next.target,
      'aria-label': next.label, autocomplete: next.autoComplete,
    })) {
      if (value === undefined) form.removeAttribute(name);
      else if (form.getAttribute(name) !== value) form.setAttribute(name, value);
    }
    if (next.content !== undefined) {
      if (!body) {
        body = doc.createElement('div');
        body.className = 'ui-form__content';
        form.prepend(body);
      }
      content(body, next.content);
    } else { body?.remove(); body = undefined; }
    paintErrors();
  }
  update(initial);
  return { update, dispose() {
    observer.disconnect();
    clear();
    form.onsubmit = form.onreset = null;
    body?.remove();
    summary.remove();
  } };
}

export function createForm(host: HTMLElement, settings: FormSettings) {
  return mountElement(host, 'form', attachForm, settings);
}

export interface CheckboxGroupItem {
  value: string;
  label: SurfaceContent;
  disabled?: boolean;
  indeterminate?: boolean;
}

export interface CheckboxGroupSettings {
  label: SurfaceContent;
  items: readonly CheckboxGroupItem[];
  name?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?(value: string[]): void;
  orientation?: 'vertical' | 'horizontal';
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  description?: SurfaceContent;
  errorMessage?: SurfaceContent;
  validationBehavior?: 'native' | 'aria';
  className?: string;
  t?: Translator;
}

export function attachCheckboxGroup(group: HTMLFieldSetElement, initial: CheckboxGroupSettings) {
  const doc = group.ownerDocument;
  const label = doc.createElement('legend');
  const choices = doc.createElement('div');
  const description = doc.createElement('div');
  const error = doc.createElement('div');
  description.id = createDomId('ui-check-description');
  description.className = 'ui-field-description';
  error.id = createDomId('ui-check-error');
  error.className = 'ui-field-error';
  choices.className = 'ui-checkbox-group__choices';
  group.append(label, choices, description, error);
  const id = createDomId('ui-checkbox-group');
  const english = createTranslator();
  let settings = initial;
  const selection = new ControllableValue<readonly string[]>(initial.defaultValue ?? []);
  const controls = new Map<string, { element: HTMLLabelElement; view: ReturnType<typeof attachCheckbox> }>();
  const events = new doc.defaultView!.AbortController();
  doc.addEventListener('reset', (event) => {
    if (event.target !== group.form) return;
    queueMicrotask(() => {
      if (event.defaultPrevented || events.signal.aborted) return;
      selection.set(settings.defaultValue ?? []);
      update(settings);
    });
  }, { signal: events.signal });
  function update(next: CheckboxGroupSettings) {
    const keys = new Set(next.items.map(item => item.value));
    if (keys.size !== next.items.length) throw new Error('Checkbox group values must be unique');
    settings = next;
    group.className = ['ui-checkbox-group', next.className].filter(Boolean).join(' ');
    group.dataset.orientation = next.orientation ?? 'vertical';
    group.disabled = !!next.disabled;
    group.toggleAttribute('data-invalid', !!next.invalid);
    if (next.invalid) group.setAttribute('aria-invalid', 'true');
    else group.removeAttribute('aria-invalid');
    content(label, next.label);
    content(description, next.description);
    content(error, next.errorMessage);
    description.hidden = next.description === undefined;
    error.hidden = !next.invalid || next.errorMessage === undefined;
    const describedBy = [!description.hidden && description.id, !error.hidden && error.id].filter(Boolean).join(' ');
    if (describedBy) group.setAttribute('aria-describedby', describedBy);
    else group.removeAttribute('aria-describedby');
    for (const [key, control] of controls) {
      if (keys.has(key)) continue;
      control.view.dispose();
      control.element.remove();
      controls.delete(key);
    }
    const selected = new Set(selection.sync(next.value));
    const requiredItem = next.required && !next.readOnly && next.validationBehavior !== 'aria' &&
      !next.items.some(item => !item.disabled && selected.has(item.value))
      ? next.items.find(item => !item.disabled) : undefined;
    next.items.forEach((item, index) => {
      let control = controls.get(item.value);
      const checkbox = {
        label: item.label, checked: selected.has(item.value), disabled: next.disabled || item.disabled,
        name: next.name, value: item.value, readOnly: next.readOnly, indeterminate: item.indeterminate,
        'aria-invalid': next.invalid ? 'true' as const : undefined,
        'aria-describedby': describedBy || undefined,
        onChange(checked: boolean) {
          const values = new Set(selection.value);
          if (checked) values.add(item.value);
          else values.delete(item.value);
          if (selection.set([...values])) update(settings);
          settings.onChange?.([...values]);
        },
      };
      if (control) control.view.update(checkbox);
      else {
        const element = doc.createElement('label');
        control = { element, view: attachCheckbox(element, checkbox) };
        controls.set(item.value, control);
      }
      const input = control.element.querySelector('input')!;
      input.setCustomValidity(item === requiredItem ? (next.t ?? english)('Choose at least one option.') : '');
      if (next.required) input.setAttribute('aria-required', 'true');
      else input.removeAttribute('aria-required');
      if (!next.name) input.removeAttribute('name');
      if (choices.children[index] !== control.element) choices.insertBefore(control.element, choices.children[index] ?? null);
    });
    group.id ||= id;
  }
  update(initial);
  return { update, dispose() {
    events.abort();
    for (const control of controls.values()) control.view.dispose();
    group.replaceChildren();
  } };
}

export function createCheckboxGroup(host: HTMLElement, settings: CheckboxGroupSettings) {
  return mountElement(host, 'fieldset', attachCheckboxGroup, settings);
}
