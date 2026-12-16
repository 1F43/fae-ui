/** Provides playback label, playback icon size, and translate for play button. */

import { createTranslator, type Translator } from '../localization/locale';
import { attachActionButton } from './actionButton';
import { mountElement } from './control';
import { PauseIcon, PlayIcon } from './icons/actions';
import { renderIcon } from './renderIcon';

export interface PlayButtonSettings {
  playing: boolean;
  onPlayingChange(playing: boolean): void;
  playLabel?: string;
  pauseLabel?: string;
  className?: string;
  disabled?: boolean;
}

export function playbackLabel(settings: PlayButtonSettings, translate: Translator) {
  return settings.playing ? settings.pauseLabel ?? translate('Pause') : settings.playLabel ?? translate('Play');
}

export const playbackIconSize = 'var(--icon-size)';

export function createPlayButton(host: HTMLElement, settings: PlayButtonSettings) {
  return mountElement(host, 'button', (button, initial) => {
    const translate = createTranslator(host.closest('[lang]')?.getAttribute('lang') ?? undefined);
    let playing: boolean | undefined;
    let icon: Node;
    function options(next: PlayButtonSettings) {
      if (playing !== next.playing) {
        playing = next.playing;
        const shape = playing ? PauseIcon : PlayIcon;
        icon = renderIcon(button.ownerDocument, shape({ size: playbackIconSize }));
      }
      const label = playbackLabel(next, translate);
      return {
        label,
        tooltip: next.disabled ? undefined : label,
        className: ['ui-play-button', next.className].filter(Boolean).join(' '),
        disabled: next.disabled,
        content: icon,
        onClick: () => next.onPlayingChange(!next.playing),
      };
    }
    const view = attachActionButton(button, 'toolbar', options(initial));
    return { update: next => view.update(options(next)), dispose: view.dispose };
  }, settings);
}
