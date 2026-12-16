/** Mounts a loading indicator in React and keeps its visibility in sync with props. */

import '../../styles/Spinner.css';
import type { CSSProperties } from 'react';
import { spinnerStyle, type SpinnerSettings } from '../../dom/loaders';
import { useLocale } from '../localization';

export type SpinnerProps = SpinnerSettings;

export function Spinner({ label, decorative, className, ...appearance }: SpinnerProps) {
  const { t } = useLocale();
  return <span
    className={['ui-spinner', className].filter(Boolean).join(' ')}
    style={spinnerStyle(appearance) as CSSProperties}
    role={decorative ? undefined : 'status'}
    aria-hidden={decorative || undefined}
    aria-label={decorative ? undefined : label || t('Loading')}
  />;
}
