/** Checks that image comparison adjusts and commits the split with the keyboard and reports both sides. */

import { fireEvent, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createImageComparison, type ImageComparisonSettings } from '../imageComparison';

const images = {
  before: { src: '/before.png', alt: 'Before image', srcSet: '/missing.png 2x', fallbackSrc: '/fallback.png' },
  after: { src: '/after.png', alt: 'After image' },
};

it('adjusts and commits the split with the keyboard and reports both sides', () => {
  const host = document.createElement('div');
  const onChange = vi.fn(), onChangeEnd = vi.fn();
  const view = createImageComparison(host, { ...images, defaultValue: 40, step: 5, onChange, onChangeEnd });
  const slider = within(host).getByRole('slider', { name: 'Compare images' });
  expect(slider).toHaveValue('40');
  fireEvent.keyDown(slider, { key: 'ArrowRight' });
  expect(slider).toHaveAttribute('aria-valuetext', 'Before: 45%, After: 55%');
  expect(onChange).toHaveBeenLastCalledWith(45);
  expect(onChangeEnd).toHaveBeenLastCalledWith(45);
  fireEvent.keyDown(slider, { key: 'Home' });
  expect(slider).toHaveValue('0');
  fireEvent.keyDown(slider, { key: 'End' });
  expect(slider).toHaveValue('100');
  view.dispose();
  fireEvent.keyDown(slider, { key: 'Home' });
  expect(onChange).toHaveBeenCalledTimes(3);
});

it('leaves a controlled position to its caller and preserves it when control is released', () => {
  const host = document.createElement('div');
  const onChange = vi.fn();
  const settings: ImageComparisonSettings = { ...images, value: 25, orientation: 'vertical', onChange };
  const view = createImageComparison(host, settings);
  const slider = within(host).getByRole('slider');
  fireEvent.keyDown(slider, { key: 'ArrowDown' });
  expect(onChange).toHaveBeenLastCalledWith(26);
  expect(slider).toHaveValue('25');
  expect(slider).toHaveAttribute('aria-orientation', 'vertical');
  view.update({ ...settings, value: 70 });
  view.update({ ...settings, value: undefined, disabled: true });
  fireEvent.keyDown(slider, { key: 'ArrowDown' });
  expect(slider).toBeDisabled();
  expect(slider).toHaveValue('70');
  expect(onChange).toHaveBeenCalledTimes(1);
  view.dispose();
});

it('drops a failed responsive source before loading its fallback', () => {
  const host = document.createElement('div');
  const view = createImageComparison(host, images);
  const image = within(host).getByRole('img', { name: 'Before image' });
  expect(image).toHaveAttribute('srcset', '/missing.png 2x');
  fireEvent.error(image);
  expect(image).not.toHaveAttribute('srcset');
  expect(image).toHaveAttribute('src', '/fallback.png');
  view.dispose();
});
