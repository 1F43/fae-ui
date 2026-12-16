/** Checks that scroll area uses the first resize notification to size the thumb without measuring during mount. */

import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ScrollArea from '../ScrollArea';

afterEach(() => vi.useRealTimers());

function renderOverflow() {
  vi.useFakeTimers();
  const view = render(<ScrollArea axis="both" viewportClassName="viewport"><div>Content</div></ScrollArea>);
  const viewport = view.container.querySelector('.viewport') as HTMLDivElement;
  Object.defineProperties(viewport, {
    clientWidth: { value: 100 }, scrollWidth: { value: 500 },
    clientHeight: { value: 100 }, scrollHeight: { value: 400 },
  });
  fireEvent.scroll(viewport);
  const thumbs = Array.from(view.container.querySelectorAll('[data-scroll-thumb]'));
  return { view, viewport, thumbs };
}

it('uses the first resize notification to size the thumb without measuring during mount', () => {
  let notify!: () => void;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) { notify = () => callback([], this); }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  const height = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(400);
  try {
    const view = render(<ScrollArea viewportClassName="viewport"><div>Content</div></ScrollArea>);
    expect(height).not.toHaveBeenCalled();
    Object.defineProperty(view.container.querySelector('.viewport'), 'clientHeight', { value: 100 });
    act(notify);
    expect(view.container.querySelector<HTMLElement>('[data-scroll-thumb]')?.style.height).toBe('28px');
  } finally {
    height.mockRestore();
    vi.unstubAllGlobals();
  }
});

describe('ScrollArea idle fading', () => {
  it('fades both thumbs while the pointer stays over idle content, and reveals them on scroll', () => {
    const { viewport, thumbs } = renderOverflow();
    fireEvent.pointerEnter(viewport.parentElement!);
    act(() => vi.advanceTimersByTime(699));
    thumbs.forEach(thumb => expect(thumb).toHaveAttribute('data-active', 'true'));
    act(() => vi.advanceTimersByTime(1));
    thumbs.forEach(thumb => expect(thumb).toHaveAttribute('data-active', 'false'));
    fireEvent.pointerMove(viewport);
    thumbs.forEach(thumb => expect(thumb).toHaveAttribute('data-active', 'false'));
    act(() => vi.advanceTimersByTime(700));
    fireEvent.scroll(viewport);
    thumbs.forEach(thumb => expect(thumb).toHaveAttribute('data-active', 'true'));
  });

  it('measures inactivity from the latest scroll and cancels pending work on unmount', () => {
    const { view, viewport, thumbs } = renderOverflow();
    act(() => vi.advanceTimersByTime(600));
    fireEvent.scroll(viewport);
    act(() => vi.advanceTimersByTime(600));
    thumbs.forEach(thumb => expect(thumb).toHaveAttribute('data-active', 'true'));
    act(() => vi.advanceTimersByTime(100));
    thumbs.forEach(thumb => expect(thumb).toHaveAttribute('data-active', 'false'));
    fireEvent.scroll(viewport);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps thumbs visible during hover and stationary dragging past the idle deadline', () => {
    const { thumbs } = renderOverflow();
    const thumb = thumbs[0];
    fireEvent.pointerEnter(thumb);
    act(() => vi.advanceTimersByTime(1000));
    expect(thumb).toHaveAttribute('data-active', 'true');
    fireEvent.pointerDown(thumb, { clientY: 10 });
    fireEvent.pointerLeave(thumb);
    act(() => vi.advanceTimersByTime(1000));
    expect(thumb).toHaveAttribute('data-active', 'true');
    fireEvent.pointerUp(window);
    act(() => vi.advanceTimersByTime(699));
    expect(thumb).toHaveAttribute('data-active', 'true');
    act(() => vi.advanceTimersByTime(1));
    expect(thumb).toHaveAttribute('data-active', 'false');
  });
});

describe('ScrollArea horizontal scrolling', () => {
  it('renders and drags a horizontal thumb without retaining drag listeners', () => {
    vi.useFakeTimers();
    const view = render(
      <ScrollArea axis="both" viewportClassName="viewport">
        <div>Wide content</div>
      </ScrollArea>,
    );
    const viewport = view.container.querySelector('.viewport') as HTMLDivElement;
    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 500 },
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 400 },
    });

    fireEvent.scroll(viewport);
    const horizontalThumb = view.container.querySelector('[data-scroll-thumb="horizontal"]') as HTMLDivElement;
    expect(horizontalThumb).toBeInTheDocument();
    expect(horizontalThumb.style.width).toBe('28px');

    fireEvent.pointerDown(horizontalThumb, { clientX: 10 });
    fireEvent.pointerMove(window, { clientX: 46 });
    expect(viewport.scrollLeft).toBe(200);
    fireEvent.pointerCancel(window);

    fireEvent.pointerMove(window, { clientX: 82 });
    expect(viewport.scrollLeft).toBe(200);
    view.unmount();
    vi.runAllTimers();
  });
});
