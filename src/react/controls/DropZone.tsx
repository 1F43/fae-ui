/** Mounts the browser drop zone in React and connects it to the component lifecycle. */

import '../../styles/Tooltip.css';
import '../../styles/FilePicker.css';
import '../../styles/DropZone.css';
import { attachDropZone, type DropZoneSettings } from '../../dom/filePicker';
import { useNativeControl } from './useNativeControl';

export type DropZoneProps = DropZoneSettings;

export function DropZone(props: DropZoneProps) {
  const ref = useNativeControl(attachDropZone, props);
  return <span ref={ref} />;
}
