/** Queues toasts and manages which notification is visible and when it expires. */

export function createToastQueue<T extends { id: string; duration?: number }>(limit = 5) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Toast limit must be a positive integer');
  let items: T[] = [];
  const timers = new Map<string, {
    remaining: number;
    started: number;
    handle?: ReturnType<typeof setTimeout>;
    reasons: Set<string>;
  }>();
  const listeners = new Set<() => void>();
  function clearTimer(id: string) {
    clearTimeout(timers.get(id)?.handle);
    timers.delete(id);
  }
  function publish() {
    for (const listener of listeners) listener();
  }
  function dismiss(id: string) {
    clearTimer(id);
    if (items.some((item) => item.id === id)) {
      items = items.filter((item) => item.id !== id);
      publish();
    }
  }
  function start(id: string, timer: NonNullable<ReturnType<typeof timers.get>>) {
    timer.started = performance.now();
    timer.handle = setTimeout(() => dismiss(id), timer.remaining);
  }
  return {
    snapshot: () => items,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    show(item: T) {
      const reasons = timers.get(item.id)?.reasons ?? new Set<string>();
      clearTimer(item.id);
      const next = items.filter((entry) => entry.id !== item.id);
      if (next.length === limit) clearTimer(next.shift()!.id);
      items = [...next, item];
      const duration = item.duration ?? 5000;
      if (duration > 0) {
        const timer = { remaining: duration, started: 0, reasons };
        timers.set(item.id, timer);
        if (!reasons.size) start(item.id, timer);
      }
      publish();
    },
    dismiss,
    pause(id: string, reason = 'manual') {
      const timer = timers.get(id);
      if (!timer || timer.reasons.has(reason)) return;
      if (!timer.reasons.size) {
        clearTimeout(timer.handle);
        timer.handle = undefined;
        timer.remaining = Math.max(0, timer.remaining - (performance.now() - timer.started));
      }
      timer.reasons.add(reason);
    },
    resume(id: string, reason = 'manual') {
      const timer = timers.get(id);
      if (timer?.reasons.delete(reason) && !timer.reasons.size) start(id, timer);
    },
    dispose() {
      for (const timer of timers.values()) clearTimeout(timer.handle);
      timers.clear();
      listeners.clear();
      items = [];
    },
  };
}
