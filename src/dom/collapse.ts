/** Provides inner, mounted, and version for collapse. */

import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';

export interface CollapseSettings {
  open: boolean;
  content?: SurfaceContent;
  keepMounted?: boolean;
  animate?: boolean;
  id?: string;
  className?: string;
}

export function createCollapse(host: HTMLElement, initial: CollapseSettings, onMountedChange?: (mounted: boolean) => void) {
  return mountElement(host, 'div', (root, settings) => {
    const win = root.ownerDocument.defaultView!;
    const inner = root.appendChild(root.ownerDocument.createElement('div'));
    inner.className = 'ui-collapse-clip';
    const body = inner.appendChild(root.ownerDocument.createElement('div'));
    body.className = 'ui-collapse-content';
    let options = settings;
    let mounted: boolean | undefined;
    let frame: number | undefined;
    let version = 0;
    let wasOpen = false;
    let closing = false;

    function cancelClose() {
      version++;
      closing = false;
      if (frame !== undefined) win.cancelAnimationFrame(frame);
      frame = undefined;
    }

    function show(mount: boolean) {
      if (mounted !== mount) {
        mounted = mount;
        onMountedChange?.(mount);
      }
      if (mount || body.firstChild) content(body, mount ? options.content : undefined);
    }

    function update(next: CollapseSettings) {
      options = next;
      root.className = ['ui-collapse', next.className].filter(Boolean).join(' ');
      root.id = next.id ?? '';
      root.toggleAttribute('data-open', next.open);
      root.toggleAttribute('data-animated', next.animate !== false);
      inner.inert = !next.open;
      if (next.open) inner.removeAttribute('aria-hidden');
      else inner.setAttribute('aria-hidden', 'true');
      if (next.open || next.keepMounted !== false) {
        if (closing) cancelClose();
        show(true);
      } else if (next.animate === false || (!wasOpen && !closing)) {
        if (closing) cancelClose();
        show(false);
      } else if (wasOpen && mounted) {
        closing = true;
        const ticket = ++version;
        frame = win.requestAnimationFrame(() => {
          frame = undefined;
          const animation = root.getAnimations?.().map((entry) => entry.finished) ?? [];
          const finish = () => {
            if (ticket !== version) return;
            closing = false;
            show(false);
          };
          if (!animation.length) finish();
          else void Promise.allSettled(animation).then(finish);
        });
      }
      wasOpen = next.open;
    }

    update(settings);
    return {
      update,
      dispose: cancelClose,
    };
  }, initial);
}
