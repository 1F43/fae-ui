/** Checks that image opens a frameless gallery, transforms the image, and restores focus on dismissal. */

import { fireEvent, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { createImage } from '..';

const host = document.createElement('div');
let image: ReturnType<typeof createImage> | undefined;
afterEach(() => {
  image?.dispose();
  host.remove();
});

it('opens a frameless gallery, transforms the image, and restores focus on dismissal', async () => {
  document.body.append(host);
  image = createImage(host, {
    src: '/workspace-thumb.png',
    alt: 'Workspace',
    preview: {
      items: [
        { src: '/workspace-thumb.png', previewSrc: '/workspace.png', alt: 'Workspace' },
        { src: '/chart.png', alt: 'Chart', caption: 'Run the chart setup.' },
      ],
    },
  });
  const trigger = within(host).getByRole('button', { name: 'Preview image: Workspace' });
  trigger.focus();
  fireEvent.click(trigger);
  const preview = within(document.body).getByRole('dialog', { name: 'Image preview' });
  const dialog = within(preview);
  expect(preview).not.toHaveClass('app-dialog-panel');
  expect(preview.querySelector('header')).toBeNull();
  fireEvent.click(dialog.getByRole('button', { name: 'Rotate right' }));
  fireEvent.click(dialog.getByRole('button', { name: 'Flip horizontally' }));
  expect(dialog.getByRole('button', { name: 'Flip horizontally' })).toHaveAttribute('aria-pressed', 'true');
  expect(dialog.getByRole('img', { name: 'Workspace' }).style.transform).toContain('rotate(90deg)');
  expect(dialog.getByRole('img', { name: 'Workspace' })).toHaveAttribute('src', '/workspace.png');
  fireEvent.click(dialog.getByRole('button', { name: 'Zoom in' }));
  expect(dialog.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
  const next = dialog.getByRole('button', { name: 'Next image' });
  next.focus();
  fireEvent.click(next);
  expect(dialog.getByRole('img', { name: 'Chart' })).toHaveAttribute('src', '/chart.png');
  expect(dialog.getByText('Run the chart setup.')).toBeVisible();
  expect(dialog.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  expect(dialog.getByRole('button', { name: 'Flip horizontally' })).toHaveAttribute('aria-pressed', 'false');
  expect(dialog.getByRole('button', { name: 'Previous image' })).toHaveFocus();
  fireEvent.click(dialog.getByRole('button', { name: 'Close' }));
  expect(preview).not.toBeInTheDocument();
  await waitFor(() => expect(trigger).toHaveFocus());
  fireEvent.click(trigger);
  fireEvent.click(within(document.body).getByRole('dialog', { name: 'Image preview' }));
  expect(within(document.body).queryByRole('dialog', { name: 'Image preview' })).toBeNull();
  fireEvent.click(trigger);
  image.dispose();
  image = undefined;
  expect(preview).not.toBeInTheDocument();
});

it('uses the fallback once and supports a non-interactive image', () => {
  document.body.append(host);
  image = createImage(host, { src: '/missing.png', alt: 'Workspace', fallbackSrc: '/fallback.png', preview: false });
  const view = within(host);
  const thumbnail = view.getByRole('img', { name: 'Workspace' });
  expect(view.queryByRole('button')).toBeNull();
  fireEvent.error(thumbnail);
  expect(thumbnail).toHaveAttribute('src', '/fallback.png');
  fireEvent.error(thumbnail);
  expect(view.getByText('Image unavailable')).toBeVisible();
});
