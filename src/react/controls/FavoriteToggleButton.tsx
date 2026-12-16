/** Renders favorite toggle button in React and forwards click events to the caller. */

import type React from 'react';
import { useActionButton } from './useActionButton';
import '../../styles/Tooltip.css';

interface FavoriteToggleButtonProps {
  isFavorite: boolean;
  label: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Shared favorite control for picker/list rows. Parent rows should use the
 * `favorite-toggle-reveal` class so an unselected star appears on row hover.
 */
export function FavoriteToggleButton({ isFavorite, label, onClick }: FavoriteToggleButtonProps) {
  const ref = useActionButton('favorite', { active: isFavorite, label });
  return <button ref={ref} type="button" onClick={onClick} />;
}
