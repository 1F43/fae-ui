/** Renders play button in React and forwards playing change and click events to the caller. */

import { playbackIconSize, playbackLabel, type PlayButtonSettings } from '../../dom/playButton';
import { useLocale } from '../localization';
import { Tooltip } from '../overlays/Tooltip';
import { PauseIcon, PlayIcon } from '../visual/Icons';
import { ToolbarButton } from './ToolbarButton';

export type PlayButtonProps = PlayButtonSettings;

export function PlayButton(settings: PlayButtonProps) {
  const { t } = useLocale();
  const { playing, onPlayingChange, className, disabled } = settings;
  const label = playbackLabel(settings, t);
  const Icon = playing ? PauseIcon : PlayIcon;
  return (
    <Tooltip content={label} disabled={disabled}>
      <ToolbarButton aria-label={label} disabled={disabled}
        className={['ui-play-button', className].filter(Boolean).join(' ')}
        onClick={() => onPlayingChange(!playing)}>
        <Icon size={playbackIconSize} />
      </ToolbarButton>
    </Tooltip>
  );
}
