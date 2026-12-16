/** Mounts an image with fallback loading and connects it to a preview viewer with zoom and rotation controls. */

import { bindImageSource } from './imageSource';
import { mountElement } from './control';
import { localeBinding, makeShell } from './dialog/shell';
import type { DialogOptions } from './dialog/settings';
import { createImageViewer } from './imageViewer';
import { renderIcon } from './renderIcon';
import { ShowPasswordIcon } from './icons/actions';

export interface ImageSource {
  src: string;
  alt: string;
  previewSrc?: string;
  fallbackSrc?: string;
  caption?: string;
}

export interface ImagePreviewActions {
  close(): void;
  previous(): void;
  next(): void;
  zoomIn(): void;
  zoomOut(): void;
  rotateLeft(): void;
  rotateRight(): void;
  flipHorizontal(): void;
  flipVertical(): void;
  reset(): void;
}

export interface ImagePreviewSettings {
  items?: readonly ImageSource[];
  initialIndex?: number;
  current?: number;
  open?: boolean;
  animate?: boolean;
  minScale?: number;
  maxScale?: number;
  scaleStep?: number;
  wheel?: boolean;
  movable?: boolean;
  mask?: boolean | { blur?: boolean; closable?: boolean };
  className?: string;
  formatCount?(current: number, total: number): string;
  onTransform?(value: { scale: number; rotate: number; flipX: boolean; flipY: boolean; x: number; y: number }): void;
  onOpenChange?(open: boolean): void;
  onChange?(index: number, previous: number): void;
  toolbar?: 'default' | 'custom' | false;
  download?: boolean | string;
  mountToolbar?(host: HTMLElement, item: ImageSource, actions: ImagePreviewActions): void | (() => void);
  mountPreview?(host: HTMLElement, image: HTMLImageElement, item: ImageSource): void | (() => void);
}

export interface ImageSettings extends ImageSource, Pick<DialogOptions, 'localeScope' | 'messages' | 't'> {
  className?: string;
  width?: number;
  height?: number;
  loading?: HTMLImageElement['loading'];
  placeholderSrc?: string;
  progress?: boolean | number;
  cover?: false | { label?: string; placement?: 'top' | 'center' | 'bottom' };
  preview?: boolean | ImagePreviewSettings;
}

export function attachImage(root: HTMLElement, initial: ImageSettings) {
  const doc = root.ownerDocument;
  const thumbnail = doc.createElement('img');
  const placeholder = doc.createElement('img');
  const status = doc.createElement('span');
  const progress = doc.createElement('progress');
  progress.className = 'ui-image__progress';
  progress.max = 100;
  const trigger = doc.createElement('button');
  const cover = doc.createElement('span');
  const label = doc.createElement('span');
  placeholder.className = 'ui-image__placeholder';
  placeholder.alt = '';
  trigger.type = 'button';
  trigger.className = 'ui-image__trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  cover.className = 'ui-image__affordance';
  cover.setAttribute('aria-hidden', 'true');
  cover.append(renderIcon(doc, ShowPasswordIcon({})), label);
  thumbnail.className = 'ui-image__thumbnail';
  status.className = 'ui-image__unavailable';
  const load = bindImageSource(thumbnail, status, placeholder, progress);
  let settings = initial, index = 0, open = false;
  let translate = (message: string) => message;
  let shell: ReturnType<typeof makeShell> | undefined;
  let viewer: ReturnType<typeof createImageViewer> | undefined;
  const options = () => typeof settings.preview === 'object' ? settings.preview : undefined;
  const items = () => options()?.items?.length ? options()!.items! : [settings];
  function render(value: boolean) {
    if (value) {
      const group = items();
      const initialIndex = group.findIndex(item => item.src === settings.src);
      const desired = options()?.current ?? (open ? index : options()?.initialIndex ?? initialIndex);
      index = Math.max(0, Math.min(group.length - 1, Math.trunc(desired) || 0));
      if (!shell) {
        shell = makeShell(trigger, false, () => ({
          title: translate('Image preview'), animate: options()?.animate,
          initialFocus: () => viewer?.closeButton ?? null, restoreFocus: () => trigger.isConnected ? trigger : false,
        }), () => requestOpen(false), false, undefined, () => {
          viewer?.dispose();
          viewer = undefined;
          shell = undefined;
        });
        viewer = createImageViewer(shell.panel, changeIndex, () => requestOpen(false));
      }
      if (!open) viewer!.reset();
      shell.panel.className = ['ui-image-preview', options()?.className].filter(Boolean).join(' ');
      const mask = options()?.mask;
      shell.panel.toggleAttribute('data-clear-mask', mask === false);
      shell.panel.toggleAttribute('data-blur-mask', typeof mask === 'object' && !!mask.blur);
      shell.panel.setAttribute('aria-label', translate('Image preview'));
      shell.panel.toggleAttribute('data-motion-disabled', options()?.animate === false);
      viewer!.update(group[index], index, group.length, options(), translate);
    }
    open = value;
    shell?.setOpen(value);
  }
  function requestOpen(value: boolean) {
    if (value === open) return;
    if (options()?.open === undefined) render(value);
    options()?.onOpenChange?.(value);
  }
  function changeIndex(step: number) {
    const previous = index, next = previous + step;
    if (next < 0 || next >= items().length) return;
    if (options()?.current === undefined) {
      index = next;
      render(true);
    }
    options()?.onChange?.(next, previous);
  }
  const locale = localeBinding<ImageSettings>(t => {
    translate = t;
    label.textContent = (settings.cover && settings.cover.label) || t('Preview image');
    cover.hidden = settings.cover === false;
    cover.dataset.placement = (settings.cover && settings.cover.placement) || 'center';
    trigger.setAttribute('aria-label', settings.alt ? t('Preview image') + ': ' + settings.alt : t('Preview image'));
    status.textContent = t('Image unavailable');
    progress.setAttribute('aria-label', t('Loading'));
    render(settings.preview !== false && (options()?.open ?? open));
  });
  trigger.onclick = () => requestOpen(true);
  function update(next: ImageSettings) {
    settings = next;
    root.className = ['ui-image', next.className].filter(Boolean).join(' ');
    for (const dimension of ['width', 'height'] as const) {
      if (next[dimension] !== undefined) thumbnail.setAttribute(dimension, String(next[dimension]));
      else thumbnail.removeAttribute(dimension);
    }
    thumbnail.style.blockSize = next.height === undefined ? '' : next.height + 'px';
    if (next.placeholderSrc) placeholder.src = next.placeholderSrc;
    else placeholder.removeAttribute('src');
    thumbnail.loading = next.loading ?? 'lazy';
    progress.toggleAttribute('data-enabled', next.progress === true || typeof next.progress === 'number');
    if (typeof next.progress === 'number') progress.value = next.progress;
    else progress.removeAttribute('value');
    load(next.src, next.alt, next.fallbackSrc);
    if (next.preview === false) {
      if (thumbnail.parentNode !== root) root.replaceChildren(thumbnail, placeholder, status, progress);
    } else if (trigger.parentNode !== root) {
      trigger.append(thumbnail, placeholder, status, cover, progress);
      root.replaceChildren(trigger);
    }
    locale.update(next);
  }
  update(initial);
  return { update, dispose() {
    shell?.dispose();
    locale.dispose();
    root.replaceChildren();
  } };
}

export function createImage(host: HTMLElement, settings: ImageSettings) {
  return mountElement(host, 'span', attachImage, settings);
}
