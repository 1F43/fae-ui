/** Mounts a search field with clear and value-change actions for its caller. */

import { applyInputAttributes, type InputAttributes } from './inputAttributes';
import type { Translator } from '../localization/locale';
import { mountElement } from './control';
import { attachActionButton } from './actionButton';
import { createIcon } from './icon';
import { SearchIcon } from './icons/utility';
import { renderIcon } from './renderIcon';

export interface SearchInputSettings extends InputAttributes {
  value?: string;
  defaultValue?: string;
  onChange?(value: string): void;
  showSearchIcon?: boolean;
  clearable?: boolean;
  clearLabel?: string;
  className?: string;
  type?: string;
  placeholder?: string;
  ariaLabel?: string;
  t?: Translator;
}
export function attachSearchField(
  field: HTMLInputElement,
  initial: Pick<SearchInputSettings, 'showSearchIcon' | 'className' | 'clearable' | 'clearLabel' | 't'> & {
    padding?: string;
    paddingLeft?: string;
  },
) {
  const doc = field.ownerDocument;
  const svg = renderIcon(doc, SearchIcon({}));
  const surface = field.parentElement;
  svg.setAttribute('class', 'app-search-input-icon');
  const padding = doc.createElement('span').style;
  let options = initial;
  let clear: { button: HTMLButtonElement; dispose(): void } | undefined;

  function removeClear() {
    clear?.dispose();
    clear?.button.remove();
    clear = undefined;
  }

  function syncClear() {
    if (!options.clearable || !surface?.classList.contains('app-search-input-surface')) {
      removeClear();
      return;
    }
    if (!clear) {
      const button = doc.createElement('button');
      const icon = doc.createElement('span');
      const glyph = createIcon(icon, { name: 'CloseIcon' });
      const action = attachActionButton(button, 'toolbar', {
        className: 'app-search-input-clear',
        content: icon,
        onClick() {
          if (field.disabled || field.readOnly || !field.value) return;
          field.focus();
          const win = doc.defaultView;
          const setValue = win && Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')?.set;
          if (setValue) setValue.call(field, '');
          else field.value = '';
          field.dispatchEvent(new (win?.Event ?? Event)('input', { bubbles: true, composed: true }));
        },
      });
      surface.append(button);
      clear = {
        button,
        dispose() {
          action.dispose();
          glyph.dispose();
        },
      };
    }
    clear.button.setAttribute('aria-label', options.clearLabel ?? options.t?.('Clear search') ?? 'Clear search');
    clear.button.hidden = !field.value || field.disabled || field.readOnly;
  }

  function paint() {
    const show = options.showSearchIcon !== false && !field.value;
    field.className = ['app-search-input', show && 'app-search-input--with-icon', options.className]
      .filter(Boolean)
      .join(' ');
    padding.padding = options.padding ?? '';
    field.style.paddingLeft = show ? 'var(--search-input-icon-padding)' : (options.paddingLeft ?? padding.paddingLeft);
    svg.toggleAttribute('data-visible', show);
    if (options.showSearchIcon === false) svg.remove();
    else if (!svg.parentNode) field.before(svg);
    syncClear();
  }
  field.addEventListener('input', paint);
  field.addEventListener('change', paint);
  paint();
  return {
    update(next: typeof initial) {
      options = next;
      paint();
    },
    dispose() {
      field.removeEventListener('input', paint);
      field.removeEventListener('change', paint);
      svg.remove();
      removeClear();
    },
  };
}
export function createSearchInput(host: HTMLElement, initial: SearchInputSettings) {
  return mountElement(
    host,
    'span',
    (root, next: SearchInputSettings) => {
      root.className = 'app-search-input-container app-search-input-surface';
      const input = root.ownerDocument.createElement('input');
      input.defaultValue = next.defaultValue ?? '';
      input.spellcheck = false;
      root.append(input);
      const surface = attachSearchField(input, next);
      let options = next;
      let lastValue = input.value;
      input.oninput = input.onchange = () => {
        if (lastValue === input.value) return;
        lastValue = input.value;
        options.onChange?.(lastValue);
      };
      function update(settings: SearchInputSettings) {
        const value = settings.value ?? options.value;
        options = settings;
        input.type = settings.type ?? 'text';
        applyInputAttributes(input, settings);
        input.placeholder = settings.placeholder ?? '';
        if (settings.ariaLabel) input.setAttribute('aria-label', settings.ariaLabel);
        else input.removeAttribute('aria-label');
        if (value !== undefined && input.value !== value) input.value = value;
        lastValue = input.value;
        surface.update(settings);
      }
      update(next);
      return {
        update,
        dispose() {
          surface.dispose();
          input.remove();
        },
      };
    },
    initial,
  );
}
