/** Checks that tooltip renders explicit content through the styled tooltip component. */

import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tooltip } from '../Tooltip';

afterEach(() => vi.useRealTimers());

describe('Tooltip', () => {
  it('renders explicit content through the styled tooltip component', async () => {
    render(<Tooltip content="Helpful details"><button type="button">Details</button></Tooltip>);
    const trigger = screen.getByRole('button', { name: 'Details' });

    fireEvent.focus(trigger);

    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Helpful details'));
    expect(screen.getByRole('tooltip')).toHaveClass('app-tooltip-content');
    expect(trigger).not.toHaveAttribute('title');
  });

  it('cancels a pending overflow tooltip when its region unmounts', () => {
    vi.useFakeTimers();
    const view = render(
      <Tooltip overflowOnly>
        <div data-tooltip-overflow="true">Clipped content</div>
      </Tooltip>,
    );
    const trigger = screen.getByText('Clipped content');
    Object.defineProperties(trigger, {
      clientWidth: { configurable: true, value: 40 },
      scrollWidth: { configurable: true, value: 120 },
      clientHeight: { configurable: true, value: 18 },
      scrollHeight: { configurable: true, value: 18 },
    });

    fireEvent.mouseOver(trigger);
    view.unmount();
    act(() => vi.runAllTimers());

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
