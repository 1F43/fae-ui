/** Checks that composition clamps progress and removes its announced value in indeterminate mode. */

import { afterEach, expect, it, vi } from 'vitest';
import { bindControl } from '../dom/control';
import { createNumberInput, createSearchInput, createTextField, createTextArea, createCollapse, createProgressBar, createProgressList, createSection, createTagInput } from '../dom';

const host = () => document.body.appendChild(document.createElement('div'));
afterEach(() => { document.body.replaceChildren(); });

it('clamps progress and removes its announced value in indeterminate mode', () => {
  const root = host();
  const progress = createProgressBar(root, { label: 'Export', value: 200, max: 100 });
  const track = root.querySelector('[role=progressbar]')!;
  expect(track).toHaveAttribute('aria-valuenow', '100');
  progress.update({ label: 'Export', max: 100 });
  expect(track).not.toHaveAttribute('aria-valuenow');
  expect(track).toHaveAttribute('data-indeterminate');
  progress.dispose();
});

it('changes completed checks back to step numbers when progress moves back', () => {
  const root = host();
  const items = ['Cart', 'Shipping', 'Payment'].map(id => ({ id, label: id }));
  const steps = createProgressList(root, { label: 'Checkout', items, selectedKey: 'Payment' });
  expect(root.querySelectorAll('.ui-progress-list__mark svg')).toHaveLength(2);
  steps.update({ label: 'Checkout', items, selectedKey: 'Shipping' });
  expect(root.querySelector('[aria-current=step] .ui-progress-list__mark')).toHaveTextContent('2');
  expect(root.querySelectorAll('.ui-progress-list__mark svg')).toHaveLength(1);
  steps.update({ label: 'Checkout', items, selectedKey: 'Payment', orientation: 'vertical' });
  expect(root.querySelectorAll('.ui-progress-list__mark svg')).toHaveLength(2);
  expect(root.querySelector('[aria-current=step] .ui-progress-list__mark')).toHaveTextContent('3');
  steps.dispose();
});

it('keeps or removes closed content according to the collapse setting', () => {
  const root = host();
  const content = document.createElement('input');
  const settings = { animate: false, content };
  const collapse = createCollapse(root, { ...settings, open: true });
  collapse.update({ ...settings, open: false });
  expect(root).toContainElement(content);
  expect(content.parentElement?.parentElement).toHaveAttribute('aria-hidden', 'true');
  collapse.update({ ...settings, open: false, keepMounted: false });
  expect(root).not.toContainElement(content);
  collapse.update({ ...settings, open: true, keepMounted: false });
  expect(root).toContainElement(content);
  collapse.dispose();
});

it('keeps a controlled section open until its caller accepts the request', () => {
  const root = host();
  const onOpenChange = vi.fn();
  const settings = { title: 'Export settings', collapsible: true, open: true, onOpenChange };
  const section = createSection(root, settings);
  const toggle = root.querySelector('button')!;
  toggle.click();
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  section.update({ ...settings, open: false });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  section.dispose();
});

it('commits a valid tag on blur and prevents edits when read-only', () => {
  const root = host();
  const onChange = vi.fn();
  const settings = { label: 'Tags', value: ['Draft'], onChange, addOnBlur: true, validateTag: (value: string) => value.length >= 3 };
  const tags = createTagInput(root, settings);
  const input = root.querySelector('input')!;
  input.focus();
  input.value = 'x';
  input.blur();
  expect(onChange).not.toHaveBeenCalled();
  input.focus();
  input.value = 'Editorial';
  input.blur();
  expect(onChange).toHaveBeenCalledExactlyOnceWith(['Draft', 'Editorial']);
  tags.update({ ...settings, readOnly: true });
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(root.querySelector('button')).toHaveAttribute('hidden');
  tags.dispose();
});

it('disposes the previous control once when an adapter switches hosts or unmounts', () => {
  const update = vi.fn();
  const dispose = vi.fn();
  const mount = vi.fn((_element: HTMLElement, _value: string) => ({ update, dispose }));
  const binding = bindControl(mount);
  const first = host();
  binding.render(first, 'one');
  binding.render(first, 'two');
  expect(update).toHaveBeenCalledExactlyOnceWith('two');
  binding.render(host(), 'three');
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(mount).toHaveBeenCalledTimes(2);
  binding.dispose();
  binding.dispose();
  expect(dispose).toHaveBeenCalledTimes(2);
});

it('submits named read-only fields and blocks numeric edits', () => {
  const form = document.body.appendChild(document.createElement('form'));
  const onChange = vi.fn();
  const settings = { label: 'Name', value: 'Ada', onChange, readOnly: true };
  const controls = [
    createTextField(form, { ...settings, name: 'name' }),
    createTextArea(form, { ...settings, name: 'notes' }),
    createSearchInput(form, { ...settings, name: 'search', clearable: true }),
    createNumberInput(form, { value: 3, onChange, name: 'count', readOnly: true }),
  ];
  try {
    expect(Object.fromEntries(new FormData(form))).toEqual({ name: 'Ada', notes: 'Ada', search: 'Ada', count: '3' });
    const field = form.querySelector('[role=spinbutton]')!;
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    field.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: -100 }));
    expect(onChange).not.toHaveBeenCalled();
    expect(form.querySelectorAll('input:read-only, textarea:read-only')).toHaveLength(4);
  } finally { controls.forEach(control => control.dispose()); }
});
