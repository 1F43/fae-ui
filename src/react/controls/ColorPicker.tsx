/** Mounts the browser color picker in React and connects it to the component lifecycle. */

import '../../styles/Tooltip.css';
import { attachColorPicker, type ColorPickerSettings } from '../../dom/colorPicker';
import { useNativeControl } from './useNativeControl';
import { useLocale } from '../localization';
import '../../styles/ColorPicker.css';
export type ColorPickerProps = Omit<ColorPickerSettings, 't'>;
export function ColorPicker(props: ColorPickerProps) {
  const { t } = useLocale();
  const ref = useNativeControl(attachColorPicker, { ...props, t });
  return <button ref={ref} />;
}
export default ColorPicker;
