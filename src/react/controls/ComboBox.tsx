/** Renders combo box in React and forwards invalid and describedby events to the caller. */

import '../../styles/Tooltip.css';
import { useCallback, useLayoutEffect, useReducer, useRef, type AriaAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { mountComboBox, type ComboBoxSettings } from '../../dom/comboBox';
import type { ComboBoxOption } from '../../dom/comboBoxOptions';
import { useLocale } from '../localization';
import '../../styles/ComboBox.virtual.css';
export type { ComboBoxOption } from '../../dom/comboBoxOptions';

type ValidationAttributes = Pick<AriaAttributes, 'aria-invalid' | 'aria-describedby' | 'aria-description'>;

export interface ComboBoxProps extends ValidationAttributes,
  Omit<ComboBoxSettings, keyof ValidationAttributes | 'locale' | 't' | 'localeScope' | 'onContentChange' |
    'renderOption' | 'renderValue'> {
  renderOption?: (option: ComboBoxOption, selected: boolean) => ReactNode;
  renderValue?: (option: ComboBoxOption) => ReactNode;
}

export function ComboBox(props: ComboBoxProps) {
  const { t, locale } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof mountComboBox> | null>(null);
  const hosts = useRef(new Map<string, { el: HTMLElement; option: ComboBoxOption }>());
  const visible = useRef(new Map(hosts.current));
  const [, redraw] = useReducer((n) => n + 1, 0);
  const slot = useCallback((key: string, option: ComboBoxOption) => {
    const previous = hosts.current.get(key);
    if (previous?.option === option) return previous.el;
    const el = previous?.el ?? root.current!.ownerDocument.createElement('span');
    el.style.display = 'contents';
    hosts.current.set(key, { el, option });
    return el;
  }, []);
  const renderOption = useCallback((option: ComboBoxOption) => slot('option:' + option.value, option), [slot]);
  const renderValue = useCallback((option: ComboBoxOption) => slot('value', option), [slot]);
  useLayoutEffect(
    () => () => {
      view.current?.dispose();
      view.current = null;
      hosts.current.clear();
    },
    [],
  );
  useLayoutEffect(() => {
    function publish() {
      for (const [key, item] of hosts.current)
        if (!item.el.isConnected && !root.current?.contains(item.el)) hosts.current.delete(key);
      const prev = visible.current,
        next = hosts.current;
      if (prev.size !== next.size || [...next].some(([key, item]) => prev.get(key) !== item)) {
        visible.current = new Map(next);
        redraw();
      }
    }
    const settings: ComboBoxSettings = {
      ...props,
      className: undefined,
      t,
      locale,
      showBackdrop: props.showBackdrop ?? true,
      showTooltips: props.showTooltips ?? true,
      'aria-invalid': props['aria-invalid'] === undefined ? undefined : String(props['aria-invalid']),
      renderOption: props.renderOption && renderOption,
      renderValue: props.renderValue && renderValue,
    };
    if (view.current) view.current.update(settings);
    else view.current = mountComboBox(root.current!, settings, publish);
  }, [props, t, locale, renderOption, renderValue]);
  useLayoutEffect(() => {
    view.current?.measure();
  });
  return (
    <>
      <div
        ref={root}
        className={props.className}
        style={{
          position: 'relative',
          minWidth: props.triggerMinWidth ?? props.minWidth ?? 'var(--combobox-min-width)',
          fontSize: 'var(--font-size)',
        }}
      />
      {[...visible.current].map(([key, { el, option }]) =>
        createPortal(
          key === 'value'
            ? props.renderValue?.(option)
            : props.renderOption?.(option, option.value === props.value),
          el,
          key,
        ),
      )}
    </>
  );
}
