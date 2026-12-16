/** Mounts the mode switch and relays changes to the selected display mode. */

import { createComboBox, type ComboBoxSettings } from './comboBox';

export interface ModeSelectorSettings<T extends string = string> extends Pick<ComboBoxSettings,
  'ariaLabel' | 'className' | 'disabled' | 'minWidth' | 'maxWidth' | 'overlayZIndex' | 'onOpenChange' |
  'triggerWidth' | 'triggerHeight' | 'triggerGap' | 'triggerPadding' | 'showTooltips' | 'showBackdrop' | 'locale' | 't'> {
  value: T;
  options: readonly { value: T; label: string; triggerLabel?: string; group?: string }[];
  onChange(value: T): void;
}

export function createModeSelector<T extends string>(host: HTMLElement, initial: ModeSelectorSettings<T>) {
  function normalize(settings: ModeSelectorSettings<T>): ComboBoxSettings {
    return {
      triggerHeight: 'var(--toolbar-item-height, var(--ui-control-height))',
      triggerMinWidth: 0, triggerWidth: 'auto',
      triggerPadding: '0 var(--toolbar-chevron-inset, calc(var(--card-gap) * 2 / 3)) 0 var(--card-gap)',
      triggerGap: 'var(--toolbar-dropdown-gap, calc(var(--card-gap) * 2 / 3))',
      showTooltips: true, showBackdrop: true, ...settings, showSearch: false,
      onChange: value => settings.onChange(value as T),
      renderValue: option => (option as { triggerLabel?: string }).triggerLabel ?? option.label,
    };
  }
  const view = createComboBox(host, normalize(initial));
  return { update: (next: ModeSelectorSettings<T>) => view.update(normalize(next)), dispose: view.dispose };
}
