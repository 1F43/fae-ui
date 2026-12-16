/** Mounts the browser image cropper in React and connects it to the component lifecycle. */

import { attachImageCropper, type ImageCropperSettings } from '../../dom/imageCropper';
import { useNativeControl } from './useNativeControl';
import '../../styles/ImageCropper.css';
import '../../styles/NumberInput.css';
import '../../styles/ToolbarButton.css';

export type ImageCropperProps = ImageCropperSettings;
export type { CropRegion } from '../../dom/imageCropper';

export function ImageCropper(props: ImageCropperProps) {
  const ref = useNativeControl(attachImageCropper, props);
  return <div ref={ref} />;
}
