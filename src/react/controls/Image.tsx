/** Mounts the browser image in React and connects it to the component lifecycle. */

import { attachImage, type ImageSettings } from '../../dom/image';
import { useLocale } from '../localization';
import { useNativeControl } from './useNativeControl';

export type ImageProps = ImageSettings;
export type { ImagePreviewSettings, ImagePreviewActions, ImageSource } from '../../dom/image';

export function Image(props: ImageProps) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLSpanElement, ImageProps>(attachImage, {
    ...props,
    t: props.t ?? (props.localeScope || props.messages ? undefined : t),
  });
  return <span ref={ref} />;
}
