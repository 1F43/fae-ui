/** Checks that picker settings passes arbitrary extensions to the chooser and reports all files in directory mode. */

import { fireEvent } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { createColorPicker, createFileInput, createTemporalPicker } from '..';

const host = () => document.body.appendChild(document.createElement('div'));
afterEach(() => document.body.replaceChildren());

it('passes arbitrary extensions to the chooser and reports all files in directory mode', () => {
  const root = host();
  const onFilesChange = vi.fn();
  const settings = { ariaLabel: 'Source', accept: '.custom,application/x-data', onFilesChange };
  const picker = createFileInput(root, settings);
  const input = root.querySelector('input')!;
  expect(input.accept).toBe(settings.accept);
  expect(input.multiple).toBe(false);
  picker.update({ ...settings, selectionMode: 'directory' });
  expect(input).toHaveAttribute('webkitdirectory');
  expect(input.accept).toBe('');
  expect(input.multiple).toBe(true);
  const files = [new File(['a'], 'one.custom'), new File(['b'], 'two.custom')];
  fireEvent.change(input, { target: { files } });
  expect(onFilesChange).toHaveBeenCalledExactlyOnceWith(files);
  picker.dispose();
});

it('opens on the latest date and moves focus across leap day without changing the value', () => {
  const root = host();
  const settings = { kind: 'date' as const, value: '2023-12-03', onChange: vi.fn(), onMonthChange: vi.fn(),
    shouldDisableDate: (date: string) => date === '2024-03-01' };
  const picker = createTemporalPicker(root, settings);
  picker.update({ ...settings, value: '2024-01-31' });
  const trigger = root.querySelector('button')!;
  fireEvent.click(trigger);
  const selected = document.querySelector('.app-temporal-picker-calendar .is-selected')!;
  expect(selected).toHaveTextContent('31');
  fireEvent.keyDown(selected, { key: 'PageDown' });
  expect(document.activeElement).toHaveTextContent(/^29$/);
  expect(settings.onMonthChange).toHaveBeenCalledWith('2024-02-01');
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
  expect(document.activeElement).toHaveTextContent(/^2$/);
  expect(settings.onChange).not.toHaveBeenCalled();
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(trigger).toHaveFocus();
  picker.dispose();
});

it('tracks external scrolling once per frame and cancels pending placement on close', async () => {
  const root = host();
  const picker = createTemporalPicker(root, { kind: 'date', onChange: vi.fn() });
  const trigger = root.querySelector('button')!;
  fireEvent.click(trigger);
  const measure = vi.spyOn(trigger, 'getBoundingClientRect');
  const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  fireEvent.scroll(document.querySelector('.app-temporal-picker-viewport')!);
  await frame();
  expect(measure).not.toHaveBeenCalled();
  fireEvent.scroll(window);
  fireEvent.scroll(window);
  await frame();
  expect(measure).toHaveBeenCalledOnce();
  fireEvent.scroll(window);
  fireEvent.click(trigger);
  await frame();
  expect(measure).toHaveBeenCalledOnce();
  picker.dispose();
});

it('uses an explicit 24-hour clock independently of the locale', () => {
  const root = host();
  const time = createTemporalPicker(root, {
    kind: 'time', locale: 'en-US', clockFormat: '24-hour', minuteStep: 5,
    value: '17:30', onChange: vi.fn(),
  });
  const trigger = root.querySelector('button')!;
  expect(trigger).toHaveTextContent('17:30');
  fireEvent.click(trigger);
  expect(document.querySelector('.app-temporal-meridiem')).toBeNull();
  const minute = document.querySelector<HTMLInputElement>('input[aria-label$=" minute"]')!;
  expect(minute.step).toBe('5');
  time.dispose();
});

it('accepts RGB input, emits hex, and shows the shared validation tooltip for out-of-range RGB', () => {
  const root = host();
  const onChange = vi.fn();
  const onApply = vi.fn(), onOpenChange = vi.fn();
  const color = createColorPicker(root, { value: '#993366', format: 'rgb', onChange, onApply, onOpenChange });
  fireEvent.click(root.querySelector('button')!);
  const field = document.querySelector<HTMLInputElement>('input[aria-label="RGB color"]')!;
  expect(field.value).toBe('rgb(153, 51, 102)');
  fireEvent.input(field, { target: { value: 'rgb(999, 10, 20)' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(document.querySelector('.app-tooltip-content[data-variant="validation"]')).toHaveTextContent('Enter a valid RGB color.');
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.input(field, { target: { value: 'rgb(12, 34, 56)' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onChange).toHaveBeenCalledExactlyOnceWith('#0c2238');
  expect(onApply).toHaveBeenCalledExactlyOnceWith('#0c2238');
  fireEvent.keyDown(field, { key: 'Escape' });
  expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  color.dispose();
});

it('accepts HSL and HSV with alpha and keeps opacity while changing hue', () => {
  const root = host();
  const onChange = vi.fn();
  const settings = { value: '#993366', format: 'hsl' as const, allowAlpha: true, onChange };
  const color = createColorPicker(root, settings);
  fireEvent.click(root.querySelector('button')!);
  const field = document.querySelector<HTMLInputElement>('input[aria-label="HSL color"]')!;
  const opacity = document.querySelector<HTMLInputElement>('input[aria-label="Opacity"]')!;
  fireEvent.input(field, { target: { value: 'hsl(120 100% 50% / 50%)' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onChange).toHaveBeenLastCalledWith('#00ff0080');
  expect(opacity.value).toBe('50');

  fireEvent.input(opacity, { target: { value: '25' } });
  const hue = document.querySelector<HTMLInputElement>('input[aria-label="Hue"]')!;
  fireEvent.input(hue, { target: { value: '240' } });
  expect(onChange).toHaveBeenLastCalledWith('#0000ff40');
  expect(opacity.value).toBe('25');

  color.update({ ...settings, format: 'hsv' });
  expect(field.value).toBe('hsv(240 100% 100% / 25.1%)');
  fireEvent.input(field, { target: { value: 'hsv(0 100% 100% / 25%)' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onChange).toHaveBeenLastCalledWith('#ff000040');
  color.dispose();
});
