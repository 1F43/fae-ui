/** Defines class name and fill used by controls. */

import { shape } from '../iconTree';
import { PlusIcon } from './actions';
import { CloseIcon } from './navigation';

export const AddIcon = () => {
  const icon = PlusIcon({ size: 'var(--square-add-button-icon-size, var(--icon-size-small))' });
  return { ...icon, attrs: { ...icon.attrs, className: 'app-add-icon' } };
};

export const RemoveIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string } = {}) => {
  const icon = CloseIcon({ size });
  return { ...icon, attrs: { ...icon.attrs, className: 'app-remove-icon' } };
};
export const FavoriteIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      className: 'favorite-toggle-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true',
      fill: 'none', stroke: 'currentColor', strokeWidth: '2', strokeLinejoin: 'round',
      style: { width: size, height: size },
    },
    shape('path', { d: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z' }),
  );
