/** Mounts the browser temporal picker in React and connects it to the component lifecycle. */

import { attachTemporalPicker, type TemporalPickerSettings, type TemporalPickerMode, type DateOrTimeSettings } from '../../dom/temporalPicker';
import { useNativeControl } from './useNativeControl';
import { useLocale } from '../localization';
import '../../styles/TemporalPicker.css';
import '../../styles/NumberInput.css';
export type { TemporalPickerMode, TemporalPickerKind, TemporalRange, TemporalValue } from '../../dom/temporalPicker';
export type TemporalPickerProps<M extends TemporalPickerMode = TemporalPickerMode> = TemporalPickerSettings<M>;

export function TemporalPicker<M extends TemporalPickerMode = 'single'>(props: TemporalPickerProps<M>): React.JSX.Element;
export function TemporalPicker(props: TemporalPickerProps): React.JSX.Element;
export function TemporalPicker(props: TemporalPickerProps) {
  const { locale, t } = useLocale();
  const ref = useNativeControl(attachTemporalPicker, {
    ...props, locale: props.locale ?? locale, t: props.t ?? (props.locale === undefined ? t : undefined),
  });
  return <button ref={ref} />;
}
function picker(kind: TemporalPickerSettings['kind']) {
  function Picker<M extends TemporalPickerMode = 'single'>(props: DateOrTimeSettings<M>): React.JSX.Element;
  function Picker(props: DateOrTimeSettings): React.JSX.Element;
  function Picker(props: DateOrTimeSettings) {
    return <TemporalPicker {...props} kind={kind} />;
  }
  return Picker;
}

export const DatePicker = picker('date');
export const TimePicker = picker('time');
export const DateTimePicker = picker('datetime');
