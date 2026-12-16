/** Renders theme switch in React and forwards change and theme value events to the caller. */

import { Tooltip } from '../overlays/Tooltip';
import { useLocale } from '../localization';
import { SurfaceIconButton } from './SurfaceIconButton';
import { themeSwitchAction, themeSwitchGlyphs, type ThemeSwitchSettings } from '../../dom/themeSwitch';
import '../../styles/ThemeSwitch.css';

export type { ColorTheme } from '../../dom/themeSwitch';
export type ThemeSwitchProps = ThemeSwitchSettings;

export function ThemeSwitch({ value, onChange, className = '', disabled }: ThemeSwitchProps) {
  const { t } = useLocale();
  const { next, label } = themeSwitchAction(value, t);
  return (
    <Tooltip content={label} side="bottom" disabled={disabled}>
      <SurfaceIconButton className={`ui-theme-switch ${className}`} data-theme-value={value} label={label}
        disabled={disabled} onClick={() => onChange(next)}>
        <span className="ui-theme-switch__icons" aria-hidden="true">
          {Object.entries(themeSwitchGlyphs).map(([name, paths]) => (
            <svg key={name} className={'ui-theme-switch__' + name} viewBox="0 0 24 24">
              {paths.map(geometry => <path key={geometry} d={geometry} />)}
            </svg>
          ))}
        </span>
      </SurfaceIconButton>
    </Tooltip>
  );
}
