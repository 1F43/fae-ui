/** Renders dropdown chevron in React and forwards open and direction events to the caller. */

import { dropdownChevronPath } from '../../dom/dropdownChevron';
interface DropdownChevronProps {
  open?: boolean;
  direction?: 'down' | 'right' | 'left' | 'top';
}

export function DropdownChevron({ open = false, direction = 'down' }: DropdownChevronProps) {
  return (
    <svg
      className="app-dropdown-chevron"
      viewBox="0 0 24 24"
      data-open={open || undefined}
      data-direction={direction}
      aria-hidden="true"
    >
      <path d={dropdownChevronPath} />
    </svg>
  );
}
