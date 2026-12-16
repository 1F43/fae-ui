/** Checks hint message results for icon. */

import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HintMessage, type HintMessageTone } from '../HintMessage';

describe('HintMessage', () => {
  it.each<[HintMessageTone, string]>([
    ['info', 'lucide-info'],
    ['success', 'lucide-circle-check'],
    ['warning', 'lucide-triangle-alert'],
    ['error', 'lucide-circle-x'],
  ])('uses the appropriate Lucide icon for the %s tone', (tone, iconClass) => {
    const view = render(<HintMessage tone={tone}>Message</HintMessage>);
    const icon = view.container.querySelector('.app-hint-message__icon svg');

    expect(icon).toHaveClass(iconClass);
    expect(icon).toHaveAttribute('aria-hidden', 'true');
  });
});
