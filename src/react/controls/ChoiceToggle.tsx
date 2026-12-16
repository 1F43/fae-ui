/** Mounts the browser choice toggle in React and forwards forwarded. */

import { attachChoiceToggle, type ChoiceToggleSettings } from '../../dom/choiceToggle';
import { useNativeControl } from './useNativeControl';
import '../../styles/ChoiceToggle.css';
import React from 'react';

export interface ChoiceToggleProps<T extends string> extends ChoiceToggleSettings<T> {
  style?: React.CSSProperties;
}

type ChoiceToggleComponent = <T extends string>(
  props: ChoiceToggleProps<T> & React.RefAttributes<HTMLDivElement>,
) => React.ReactElement | null;

export const ChoiceToggle = React.forwardRef(function ChoiceToggleInner<T extends string>(
  { style, ...props }: ChoiceToggleProps<T>,
  forwarded: React.ForwardedRef<HTMLDivElement>,
) {
  const ref = useNativeControl<HTMLDivElement, typeof props>(attachChoiceToggle<T>, props);
  React.useImperativeHandle(forwarded, () => ref.current!, [ref]);
  return <div ref={ref} style={style} />;
}) as ChoiceToggleComponent;
