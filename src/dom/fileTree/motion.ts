/** Connects file tree model and file tree row for file tree motion. */

import { readSlideTiming } from '@fae-suite/core/motion';
import type { FileTreeRow } from './model';
import type { createFileTreeRow } from './row';

type Rows = ReadonlyMap<string, FileTreeRow>;
type View = ReturnType<typeof createFileTreeRow>;

export function createFileTreeMotion(viewport: HTMLElement, views: Map<string, View>) {
  const animations = new Set<Animation>();
  const leaving = new Set<View>();

  function cancel() {
    for (const animation of animations) animation.cancel();
    animations.clear();
    for (const view of leaving) view.dispose();
    leaving.clear();
  }

  function begin(before: Rows, after: Rows, height: number) {
    cancel();
    if (!height || !viewport.animate) return;
    const timing = readSlideTiming(viewport, '--ui-disclosure-duration');
    if (!timing.duration) return;
    const oldHeight = viewport.clientHeight;
    const scroll = viewport.scrollTop;
    const play = (element: HTMLElement, frames: Keyframe[]) => {
      const animation = element.animate(frames, { ...timing, fill: 'both' });
      animations.add(animation);
    };

    // Virtual rows are absolute. Clip each mounted run at the same moving fold.
    function fold(source: Rows, target: Rows, opening: boolean) {
      const changed: { id: string; view: View; index: number }[] = [];
      for (const [id, view] of views) {
        const row = source.get(id);
        if (row && !target.has(id)) changed.push({ id, view, index: row.index });
      }
      changed.sort((a, b) => a.index - b.index);
      for (let first = 0; first < changed.length;) {
        let last = first;
        while (last + 1 < changed.length && changed[last + 1].index === changed[last].index + 1) last++;
        for (let i = first; i <= last; i++) {
          const { id, view } = changed[i];
          const frames = [
            { opacity: 0, clipPath: 'inset(0 0 ' + (i - first + 1) * height + 'px 0)' },
            { opacity: 1, clipPath: 'inset(0 0 ' + (i - last) * height + 'px 0)' },
          ];
          play(view.element, opening ? frames : frames.reverse());
          if (!opening) {
            view.element.inert = true;
            view.element.setAttribute('aria-hidden', 'true');
            view.element.removeAttribute('data-focused');
            leaving.add(view);
            views.delete(id);
          }
        }
        first = last + 1;
      }
    }

    fold(before, after, false);
    return () => {
      fold(after, before, true);
      const newHeight = viewport.clientHeight;
      const scrollDelta = viewport.scrollTop - scroll;
      const limit = Math.max(oldHeight, newHeight);
      if (oldHeight !== newHeight) play(viewport, [{ height: oldHeight + 'px' }, { height: newHeight + 'px' }]);
      for (const [id, view] of views) {
        const from = before.get(id), to = after.get(id);
        if (!from || !to || from.index === to.index) continue;
        const offset = (from.index - to.index) * height + scrollDelta;
        const distance = Math.max(-limit, Math.min(offset, limit));
        if (distance) play(view.element, [{ translate: '0 ' + distance + 'px' }, { translate: 'none' }]);
      }
      const [first] = animations;
      if (first) first.onfinish = first.oncancel = () => { if (animations.has(first)) cancel(); };
    };
  }

  return { begin, cancel };
}
