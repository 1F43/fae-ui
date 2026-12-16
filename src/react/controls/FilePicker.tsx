/** Mounts the browser file picker in React and connects it to the component lifecycle. */

import '../../styles/Tooltip.css';
import { attachFilePicker, type FilePickerSettings } from '../../dom/filePicker';
import { useNativeControl } from './useNativeControl';
import '../../styles/FilePicker.css';

export type FilePickerProps = FilePickerSettings;
export function FilePicker(props: FilePickerProps) {
  const ref = useNativeControl(attachFilePicker, props);
  return <span ref={ref} />;
}
