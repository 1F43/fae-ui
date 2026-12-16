/** Mounts the browser additional controls in React and connects it to the component lifecycle. */

import { useLocale } from '../localization';
import type { ControlFactory } from '../../dom/control';
import {
  createMenuBar,
  type MenuBarSettings,
  createNavigationMenu,
  type NavigationMenuSettings,
  createPasswordInput,
  type PasswordInputSettings,
  createOneTimePassword,
  type OneTimePasswordSettings,
  createMultiToggle,
  type MultiToggleSettings,
  createContextMenuRegion,
  type ContextMenuRegionSettings,
  type SeparatorSettings,
} from '../../dom';
import { useNativeControl } from './useNativeControl';

function nativeControl<T>(create: ControlFactory<T>) {
  return function NativeControl(settings: T) {
    const ref = useNativeControl<HTMLDivElement, T>(create, settings);
    return <div ref={ref} />;
  };
}

export const MenuBar = nativeControl<MenuBarSettings>(createMenuBar);
export const NavigationMenu = nativeControl<NavigationMenuSettings>(createNavigationMenu);
export function PasswordInput(props: PasswordInputSettings) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, PasswordInputSettings>(createPasswordInput, { ...props, t: props.t ?? t });
  return <div ref={ref} />;
}
export const OneTimePassword = nativeControl<OneTimePasswordSettings>(createOneTimePassword);
export const MultiToggle = nativeControl<MultiToggleSettings>(createMultiToggle);
export const ContextMenuRegion = nativeControl<ContextMenuRegionSettings>(createContextMenuRegion);

export function Separator({ orientation = 'horizontal', decorative, className, label }: SeparatorSettings) {
  return <span className={className ? 'ui-separator ' + className : 'ui-separator'}
    data-orientation={orientation} aria-hidden={decorative || undefined}
    role={decorative ? undefined : 'separator'} aria-orientation={decorative ? undefined : orientation}
    aria-label={decorative ? undefined : label} />;
}
