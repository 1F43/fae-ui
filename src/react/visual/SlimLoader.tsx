/** Mounts the browser slim loader in React and connects it to the component lifecycle. */

import '../../styles/SlimLoader.css';
import { attachSlimLoader, type LoaderSettings } from '../../dom/loaders';
import { useNativeControl } from '../controls/useNativeControl';
import { useLocale } from '../localization';

export type SlimLoaderProps = LoaderSettings;

export function SlimLoader(props: SlimLoaderProps) {
  const { t } = useLocale();
  const ref = useNativeControl(attachSlimLoader, { ...props, label: props.label || t('Loading') });
  return <span ref={ref} />;
}
