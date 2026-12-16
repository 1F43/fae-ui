/** Verifies that the implementation keeps the example preview interactive and switches between supplied source files. */

import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CodeBlock } from '../CodeBlock';

it('keeps the example preview interactive and switches between supplied source files', async () => {
  const files = [{ name: 'one.txt', code: 'first' }, { name: 'two.txt', code: 'second' }];
  const view = render(<CodeBlock files={files} title="one.txt" preview={<input aria-label="Example field" />} />);
  expect(screen.getAllByText('one.txt')).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Copy' })).toHaveAttribute('data-icon-only');
  fireEvent.click(screen.getByRole('button', { name: 'Source file' }));
  fireEvent.click(await screen.findByRole('option', { name: 'two.txt' }));
  expect(screen.getByText('second')).toBeVisible();
  fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
  expect(screen.getByRole('textbox', { name: 'Example field' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'Code' }));
  expect(screen.queryByRole('textbox', { name: 'Example field' })).toBeNull();
  view.rerender(<CodeBlock files={files} title="Project files" preview={false} />);
  expect(screen.queryByRole('tab', { name: 'Preview' })).toBeNull();
  expect(screen.getByText('Project files')).toBeVisible();
  expect(screen.getByText('second')).toBeVisible();
});

