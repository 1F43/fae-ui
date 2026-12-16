/** Mounts the browser number input in React and forwards on mouse down. */

import type { CSSProperties, MouseEventHandler } from 'react';
import { attachNumberInput, type NumberInputSettings } from '../../dom/numberInput';
import { useNativeControl } from './useNativeControl';
import { useLocale } from '../localization';
import '../../styles/NumberInput.css';

export interface NumberInputProps extends Omit<NumberInputSettings, 't'> {
  style?: CSSProperties;
  onMouseDown?: MouseEventHandler<HTMLDivElement>;
}

export function NumberInput({ style, onMouseDown, ...props }: NumberInputProps) {
  const { locale, t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, NumberInputSettings>(attachNumberInput,
    { ...props, locale: props.locale ?? locale, t: props.locale === undefined ? t : undefined });
  return <div ref={ref} style={style} onMouseDown={onMouseDown} />;
}
