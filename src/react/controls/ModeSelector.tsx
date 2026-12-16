/** Mounts the browser mode selector in React and connects it to the component lifecycle. */

import { createModeSelector, type ModeSelectorSettings } from '../../dom/modeSelector';
import { useLocale } from '../localization';
import { useNativeControl } from './useNativeControl';

export type ModeSelectorProps<T extends string> = Omit<ModeSelectorSettings<T>, 'locale' | 't'>;

export function ModeSelector<T extends string>({ className, ...settings }: ModeSelectorProps<T>) {
  const { locale, t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, ModeSelectorSettings<T>>(createModeSelector<T>, { ...settings, locale, t });
  return <div ref={ref} className={className} />;
}
