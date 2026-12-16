/** Manages value changes, visibility, and click actions for theme switch. */

import { createTranslator, type Translator } from '../localization/locale';
import { attachActionButton } from './actionButton';
import { mountElement } from './control';

export type ColorTheme = 'light' | 'dark';

export interface ThemeSwitchSettings {
  value: ColorTheme;
  onChange: (theme: ColorTheme) => void;
  className?: string;
  disabled?: boolean;
}

export const themeSwitchGlyphs = {
  sun: [
    'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    'M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4',
  ],
  moon: [
    'M9.15 4.33a8.5 8.5 0 1 0 10.52 10.53a7.6 7.6 0 0 1-10.52-10.53Z',
    'M18 3.5q.5 2.3 3 3-2.5.7-3 3-.5-2.3-3-3 2.5-.7 3-3Z',
  ],
} as const;

export function themeSwitchAction(value: ColorTheme, translate: Translator) {
  const next = value === 'dark' ? 'light' : 'dark';
  const label = translate(next === 'light' ? 'Switch to light theme' : 'Switch to dark theme');
  return { next, label } as const;
}

export function createThemeSwitch(host: HTMLElement, settings: ThemeSwitchSettings) {
  return mountElement(host, 'button', (button, initial) => {
    const doc = button.ownerDocument;
    const translate = createTranslator(host.closest('[lang]')?.getAttribute('lang') ?? undefined);
    const icons = doc.createElement('span');
    const svgNamespace = 'http://www.w3.org/2000/svg';
    icons.className = 'ui-theme-switch__icons';
    icons.setAttribute('aria-hidden', 'true');
    for (const [name, paths] of Object.entries(themeSwitchGlyphs)) {
      const svg = doc.createElementNS(svgNamespace, 'svg');
      svg.setAttribute('class', 'ui-theme-switch__' + name);
      svg.setAttribute('viewBox', '0 0 24 24');
      for (const geometry of paths) {
        const path = doc.createElementNS(svgNamespace, 'path');
        path.setAttribute('d', geometry);
        svg.append(path);
      }
      icons.append(svg);
    }

    function buttonSettings(options: ThemeSwitchSettings) {
      const { next, label } = themeSwitchAction(options.value, translate);
      button.dataset.themeValue = options.value;
      return {
        className: ['ui-theme-switch', options.className].filter(Boolean).join(' '),
        disabled: options.disabled,
        label,
        tooltip: options.disabled ? undefined : label,
        content: icons,
        onClick: () => options.onChange(next),
      };
    }

    const view = attachActionButton(button, 'surface', buttonSettings(initial));
    return {
      update: (next: ThemeSwitchSettings) => view.update(buttonSettings(next)),
      dispose: view.dispose,
    };
  }, settings);
}
