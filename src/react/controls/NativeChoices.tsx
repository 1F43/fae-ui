/** Mounts the browser native choices in React and forwards attach and panel. */

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePortalSlots } from './useContentSlots';
import { useControlBinding } from './useNativeControl';
import type { ControlFactory } from '../../dom/control';
import type { ChoiceOption, ChoiceSettings } from '../../dom/choices';
import type { TabSelectorItem, TabSelectorOptions } from '../../dom/tabSelector';

type NativeOption = ChoiceOption & TabSelectorItem;
type NativeSettings = Omit<ChoiceSettings & TabSelectorOptions, 'options'> & {
  options: readonly NativeOption[];
};
type Option = Omit<NativeOption, 'label' | 'panel'> & { label: ReactNode; panel?: ReactNode };
type Settings = Omit<NativeSettings, 'options'> & { options: readonly Option[] };

export function NativeChoices({
  attach,
  settings,
}: {
  attach: ControlFactory<NativeSettings>;
  settings: Settings;
}) {
  const root = useRef<HTMLDivElement>(null);
  const binding = useControlBinding(attach);
  const slots = usePortalSlots();
  useLayoutEffect(() => {
    const rootElement = root.current!;
    slots.sync(rootElement.ownerDocument, (slot, host) => {
      const options = settings.options.map(option => ({
        ...option,
        label: slot('label:' + option.value, option.label) ?? '',
        panel: option.panel === undefined || typeof option.panel === 'string'
          ? option.panel : host('panel:' + option.value),
      }));
      binding.render(rootElement, { ...settings, options });
    });
  });
  return (
    <>
      <div ref={root} />
      {settings.options.flatMap(option => (['label', 'panel'] as const).map(field => {
        if (field === 'panel' && settings.keepPanelsMounted === false && option.value !== settings.value) return null;
        return slots.portal(field + ':' + option.value, option[field]);
      }))}
    </>
  );
}
