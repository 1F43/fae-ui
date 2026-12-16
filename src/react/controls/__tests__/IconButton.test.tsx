/** Checks that icon button uses the same copy glyph in actions, copyable labels and code blocks. */

import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createIconButton, createIconToggleButton } from '../../../dom';
import { IconButton, IconToggleButton } from '../IconButton';
import { CopyableLabel } from '../CopyableLabel';
import { CodeBlock } from '../CodeBlock';

it('uses the same copy glyph in actions, copyable labels and code blocks', () => {
  const { container } = render(<>
    <IconButton label="Copy item" icon="CopyIcon" />
    <CopyableLabel value="ABC">ID</CopyableLabel>
    <CodeBlock code="const id = 1" />
  </>);
  const icon = screen.getByRole('button', { name: 'Copy item' }).querySelector('svg')!;
  const copies = container.querySelectorAll('.copyable-label__icon > svg');
  expect(copies).toHaveLength(2);
  copies.forEach(copy => expect(copy.innerHTML).toBe(icon.innerHTML));
});

it('keeps focus while switching between named and custom icons', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const onClick = vi.fn();
  const settings = { label: 'Add', icon: 'AddIcon', onClick } as const;
  const control = createIconButton(host, settings);
  const button = host.querySelector('button')!;
  button.focus();
  button.click();
  expect(button).not.toHaveAttribute('aria-pressed');
  const custom = document.createElement('span');
  control.update({ ...settings, variant: 'bordered', icon: custom });
  expect(button).toHaveFocus();
  expect(button.firstChild).toBe(custom);
  control.update({ ...settings, disabled: true });
  button.click();
  expect(onClick).toHaveBeenCalledOnce();
  expect(custom.isConnected).toBe(false);
  control.dispose();
  expect(host.childElementCount).toBe(0);
  host.remove();
});

it('shows the visibility state and supports a custom active icon', () => {
  const host = document.createElement('div');
  const settings = { label: 'Visibility', icon: 'VisibilityIcon', active: false } as const;
  const control = createIconToggleButton(host, settings);
  const button = host.querySelector('button')!;
  expect(button.querySelectorAll('path')).toHaveLength(2);
  control.update({ ...settings, active: true });
  expect(button.querySelectorAll('path')).toHaveLength(1);
  expect(button).toHaveAttribute('aria-pressed', 'true');
  control.dispose();

  const props = { label: 'Playback', icon: <span>Play</span>, activeIcon: <span>Pause</span> };
  const view = render(<IconToggleButton {...props} active={false} />);
  const play = screen.getByRole('button', { name: 'Playback', pressed: false });
  expect(play).toHaveTextContent('Play');
  view.rerender(<IconToggleButton {...props} active />);
  expect(play).toHaveAttribute('aria-pressed', 'true');
  expect(play).toHaveTextContent('Pause');
});
