/** Checks that loaders updates individual dots without replacing them and restores inherited colors. */

import { expect, it } from 'vitest';
import { createSlimLoader, createSpinner } from '..';

it('updates individual dots without replacing them and restores inherited colors', () => {
  const host = document.createElement('div');
  const loader = createSlimLoader(host);
  const root = host.firstElementChild as HTMLElement;
  const first = root.firstElementChild;
  expect(root.children).toHaveLength(3);
  expect(root.getAttribute('role')).toBe('status');
  loader.update({ color: 'blue', dotColors: [undefined, 'red'], duration: 500 });
  expect(root.firstElementChild).toBe(first);
  expect(root.style.getPropertyValue('--slim-loader-color')).toBe('blue');
  expect(root.style.getPropertyValue('--slim-loader-dot-2-color')).toBe('red');
  expect(root.style.getPropertyValue('--slim-loader-duration')).toBe('500ms');
  loader.update({ dotColors: ['green', 'blue', 'red'] });
  expect(root.style.getPropertyValue('--slim-loader-color')).toBe('');
  expect(root.style.getPropertyValue('--slim-loader-dot-3-color')).toBe('red');
  loader.update({});
  expect(root.style.length).toBe(0);
  loader.dispose();
  expect(host.childElementCount).toBe(0);
});

it('switches the spinner between decorative and named status modes', () => {
  const host = document.createElement('div');
  const spinner = createSpinner(host, { decorative: true, size: 24 });
  const root = host.firstElementChild as HTMLElement;
  expect(root.getAttribute('aria-hidden')).toBe('true');
  expect(root.hasAttribute('role')).toBe(false);
  expect(root.style.getPropertyValue('--spinner-size')).toBe('24px');
  spinner.update({ label: 'Syncing', strokeWidth: 3 });
  expect(root.hasAttribute('aria-hidden')).toBe(false);
  expect(root.getAttribute('role')).toBe('status');
  expect(root.getAttribute('aria-label')).toBe('Syncing');
  expect(root.style.getPropertyValue('--spinner-size')).toBe('');
  expect(root.style.getPropertyValue('--spinner-stroke')).toBe('3px');
  spinner.dispose();
});
