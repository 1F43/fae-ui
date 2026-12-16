/** Keeps an overlay mounted while it enters or leaves, then releases its host. */

import { useLayoutEffect, useRef, useState } from 'react';

export function useOverlayPresence(open: boolean, animationName: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  useLayoutEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const exit = ref.current?.getAnimations?.().find(a => 'animationName' in a && a.animationName === animationName);
    if (!exit) {
      setMounted(false);
      return;
    }
    let cancelled = false;
    const finish = () => { if (!cancelled) setMounted(false); };
    void exit.finished.then(finish, finish);
    return () => { cancelled = true; };
  }, [open, animationName]);
  return { ref, present: open || mounted, exiting: open ? undefined : '' };
}
