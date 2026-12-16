/** Connects navigation triggers to their panels so active content and focus stay synchronized. */

import { createPanelMotion } from './panelMotion';

export type NavigationPanelHost = HTMLElement | ((rail: HTMLElement) => HTMLElement | null);

export function bindNavigationPanels(rail: HTMLElement) {
  let host: HTMLElement | null = null;
  let revision = 0;
  let motion: ReturnType<typeof createPanelMotion> | undefined;
  const restore = new Map<HTMLElement, () => void>();

  function reset() {
    motion?.dispose();
    motion = undefined;
    for (const release of restore.values()) release();
    restore.clear();
    host = null;
  }

  function sync(next: HTMLElement | null, activeId: string | undefined, animate = true) {
    if (host !== next) {
      reset();
      host = next;
      if (host) motion = createPanelMotion(rail, host);
    }
    if (!host || !motion) return;
    const panels = new Map<string, HTMLElement>();
    for (const panel of host.querySelectorAll<HTMLElement>(':scope > [data-navigation-panel]')) {
      const id = panel.dataset.navigationPanel!;
      panels.set(id, panel);
      if (restore.has(panel)) continue;
      const { hidden, inert, ariaHidden } = panel;
      restore.set(panel, () => {
        panel.hidden = hidden;
        panel.inert = inert;
        panel.ariaHidden = ariaHidden;
      });
      panel.hidden = true;
    }
    motion.update(activeId ?? '', activeId == null ? undefined : panels.get(activeId), new Set(panels.keys()), animate);
    for (const [panel, release] of restore) {
      if (panels.get(panel.dataset.navigationPanel!) !== panel) {
        release();
        restore.delete(panel);
      }
    }
  }

  return {
    update(target: NavigationPanelHost | undefined, activeId?: string, animate?: boolean) {
      const current = ++revision;
      if (typeof target !== 'function') return sync(target ?? null, activeId, animate);
      // Frameworks can mount the sibling panels after the rail.
      queueMicrotask(() => {
        if (current === revision) sync(target(rail), activeId, animate);
      });
    },
    dispose() {
      revision++;
      reset();
    },
  };
}
