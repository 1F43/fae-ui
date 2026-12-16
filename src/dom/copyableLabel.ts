/** Manages visibility for copyable label. */

import { content as writeContent } from './surfaces';
import { createMenu } from '@fae-suite/core/menu';
import { createTranslator, type Translator } from '../localization/locale';
import { attachTooltip } from './tooltip';
import { CopyIcon } from './icons/actions';
import { renderIcon } from './renderIcon';
import { createCheckMark } from './checkMark';
import { mountElement } from './control';
export interface CopyableLabelSettings {
  value?: string | null;
  content?: Node | string;
  className?: string;
  ariaLabel?: string;
  tooltip?: string;
  onCopy?(value: string): void;
  onCopyError?(error: unknown): void;
  t?: Translator;
}
export function attachCopyableLabel(button: HTMLButtonElement, initial: CopyableLabelSettings) {
  const doc = button.ownerDocument,
    content = doc.createElement('span'),
    icon = doc.createElement('span'),
    status = doc.createElement('span');
  content.className = 'copyable-label__content';
  icon.className = 'copyable-label__icon';
  icon.setAttribute('aria-hidden', 'true');
  status.className = 'copyable-label__status';
  status.setAttribute('role', 'status');
  button.append(content, status);
  const copyIcon = renderIcon(doc, CopyIcon({}));
  const checkIcon = createCheckMark(doc);
  icon.append(copyIcon);
  const menu = createMenu(button.parentElement ?? doc.body);
  let options = initial,
    version = 0,
    feedbackTimer: number | undefined;
  const win = doc.defaultView!;
  const english = createTranslator(),
    t = (key: string) => (options.t ?? english)(key);
  const tooltip = attachTooltip(button, () => status.textContent || options.tooltip || options.value || undefined);
  function feedback(state?: 'copied' | 'failed') {
    win.clearTimeout(feedbackTimer);
    feedbackTimer = undefined;
    button.toggleAttribute('data-copy-failed', state === 'failed');
    button.toggleAttribute('data-copied', state === 'copied');
    const glyph = state === 'copied' ? checkIcon : copyIcon;
    if (icon.firstChild !== glyph) icon.replaceChildren(glyph);
    status.textContent = state === 'copied' ? t('Copied') : state === 'failed' ? t('Could not copy value.') : '';
    tooltip.update();
    if (state === 'copied') feedbackTimer = win.setTimeout(() => feedback(), 1600);
  }
  async function copy() {
    const value = options.value;
    if (!value) return;
    const ticket = ++version;
    feedback();
    try {
      const clipboard = win.navigator.clipboard;
      if (!clipboard?.writeText) throw new Error('Clipboard unavailable');
      await clipboard.writeText(value);
    } catch (error) {
      if (ticket === version) {
        feedback('failed');
        options.onCopyError?.(error);
      }
      return;
    }
    if (ticket !== version) return;
    feedback('copied');
    options.onCopy?.(value);
  }
  button.type = 'button';
  button.onclick = copy;
  button.oncontextmenu = (event) => {
    if (!options.value) return;
    event.preventDefault();
    menu.open([{ id: 'copy', label: t('Copy'), run: copy }], t('Copy'), event.clientX, event.clientY);
  };
  function update(next: CopyableLabelSettings) {
    if (next.value !== options.value) {
      version++;
      feedback();
    }
    options = next;
    button.disabled = !next.value;
    button.className = ('copyable-label ' + (next.className ?? '')).trim();
    button.setAttribute('aria-label', next.ariaLabel ?? t('Copy value'));
    if (next.value) {
      button.dataset.contextMenuTrigger = 'true';
      if (!icon.parentNode) status.before(icon);
    } else {
      delete button.dataset.contextMenuTrigger;
      icon.remove();
    }
    const label = next.content ?? next.value ?? '';
    const iconOnly = label === '' && !!next.value;
    button.toggleAttribute('data-icon-only', iconOnly);
    content.hidden = iconOnly;
    writeContent(content, label);
    tooltip.update();
  }
  update(initial);
  return {
    update,
    dispose() {
      version++;
      win.clearTimeout(feedbackTimer);
      menu.dispose();
      tooltip.dispose();
      button.onclick = null;
      button.oncontextmenu = null;
      content.remove();
      status.remove();
      icon.remove();
    },
  };
}
export const createCopyableLabel = (host: HTMLElement, options: CopyableLabelSettings) =>
  mountElement(host, 'button', attachCopyableLabel, options);
