/** Provides content transition, enter content, and animation for panel motion. */

import { panelOffsets, readSlideTiming, slidePanelPair } from '@fae-suite/core/motion';

function enterContent(element: HTMLElement, start: string, timing: ReturnType<typeof readSlideTiming>) {
  return element.animate([{ translate: start, opacity: 0 }, { translate: '0 0', opacity: 1 }], timing);
}

export function createContentTransition(host: HTMLElement, order: readonly string[], orientation: 'horizontal' | 'vertical' = 'horizontal') {
  let active: string | undefined;
  let animation: Animation | undefined;
  function cancel() {
    animation?.cancel();
    animation = undefined;
  }
  return {
    update(key: string) {
      if (key === active) return;
      const previous = active;
      active = key;
      cancel();
      if (previous === undefined || !host.animate) return;
      const timing = readSlideTiming(host, '--ui-panel-duration');
      if (!timing.duration) return;
      const forward = order.indexOf(key) > order.indexOf(previous);
      const { start } = panelOffsets(host, orientation === 'vertical', forward);
      const current = animation = enterContent(host, start, timing);
      current.onfinish = () => { if (animation === current) animation = undefined; };
    },
    dispose: cancel,
  };
}

function setCurrent(panel: HTMLElement, current: boolean) {
  panel.inert = !current;
  if (current) panel.removeAttribute('aria-hidden');
  else panel.setAttribute('aria-hidden', 'true');
}

export function createPanelMotion(root: HTMLElement, panels: HTMLElement) {
  let active: HTMLElement | undefined;
  let activeKey: string | undefined;
  let leaving: HTMLElement | undefined;
  let entrance: Animation | undefined;
  let exit: Animation | undefined;

  function finish() {
    entrance?.cancel();
    exit?.cancel();
    entrance = exit = undefined;
    if (leaving) {
      leaving.hidden = leaving !== active;
      delete leaving.dataset.tabLeaving;
      leaving = undefined;
    }
    panels.removeAttribute('data-tab-sliding');
  }

  function update(key: string, next: HTMLElement | undefined, order: Set<string>, enabled = true) {
    if (next === active) {
      if (!enabled || (leaving && leaving.parentNode !== panels)) finish();
      return;
    }

    const previous = active;
    const previousKey = activeKey;
    active = next;
    activeKey = key;
    if (previous) setCurrent(previous, false);
    if (next) {
      setCurrent(next, true);
      next.hidden = false;
    }
    if (!enabled || !next || !previous || previousKey === undefined || !next.animate) {
      finish();
      if (previous) previous.hidden = true;
      return;
    }

    const timing = readSlideTiming(panels, '--ui-panel-duration');
    if (timing.duration && next === leaving && entrance && exit) {
      delete next.dataset.tabLeaving;
      previous.dataset.tabLeaving = '';
      leaving = previous;
      entrance.reverse();
      exit.reverse();
      [entrance, exit] = [exit, entrance];
      return;
    }

    finish();
    previous.hidden = true;
    if (!timing.duration) return;
    const vertical = (root.dataset.navigationAxis ?? root.dataset.orientation) === 'vertical';
    const keys = [...order];
    const forward = keys.indexOf(key) > keys.indexOf(previousKey);
    const paired = previous.parentNode === panels && previous.hasChildNodes();
    panels.dataset.tabSliding = '';
    if (paired) {
      leaving = previous;
      previous.dataset.tabLeaving = '';
      previous.hidden = false;
      ({ entrance, exit } = slidePanelPair(previous, next, root, panels, vertical, forward, timing));
    } else {
      entrance = enterContent(next, panelOffsets(root, vertical, forward).start, timing);
    }
    const transition = entrance;
    transition.onfinish = () => {
      if (entrance === transition || exit === transition) finish();
    };
  }

  return { update, dispose: finish };
}
