/** Mounts the browser image comparison in React and connects it to the component lifecycle. */

import { attachImageComparison, type ImageComparisonSettings } from '../../dom/imageComparison';
import { useLocale } from '../localization';
import { useNativeControl } from './useNativeControl';

export type ImageComparisonProps = ImageComparisonSettings;
export type { ImageComparisonSource } from '../../dom/imageComparison';

export function ImageComparison(props: ImageComparisonProps) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, ImageComparisonProps>(attachImageComparison, { ...props, t: props.t ?? t });
  return <div ref={ref} />;
}
