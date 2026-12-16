/** Mounts the browser search input in React and forwards padding and padding left. */

import { forwardRef, useImperativeHandle, type InputHTMLAttributes } from 'react';
import { useLocale } from '../localization';
import { attachSearchField, type SearchInputSettings } from '../../dom/searchInput';
import { useNativeControl } from './useNativeControl';
import '../../styles/SearchInput.css';

export interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement>,
  Pick<SearchInputSettings, 'showSearchIcon' | 'clearable' | 'clearLabel'> {}
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { className, showSearchIcon, clearable, clearLabel, type = 'text', ...props },
  forwarded,
) {
  const { t } = useLocale();
  const length = (value: string | number | undefined) => (typeof value === 'number' ? value + 'px' : value);
  const ref = useNativeControl(attachSearchField, {
    className,
    showSearchIcon,
    clearable,
    clearLabel,
    t,
    padding: length(props.style?.padding),
    paddingLeft: length(props.style?.paddingLeft),
  });
  useImperativeHandle(forwarded, () => ref.current!, [ref]);
  return (
    <span className="app-search-input-container app-search-input-surface">
      <input spellCheck={false} {...props} type={type} ref={ref} />
    </span>
  );
});
