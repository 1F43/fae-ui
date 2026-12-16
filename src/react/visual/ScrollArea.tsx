/** Mounts the browser scroll area in React and forwards children and viewport style. */

import { attachScrollArea, type ScrollAreaVisibility } from '../../dom/scrollArea';
import React, { useRef, useEffect, useCallback } from 'react';
import '../../styles/ScrollArea.css';

export interface ScrollAreaProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  viewportStyle?: React.CSSProperties;
  autoSize?: boolean;
  axis?: 'y' | 'x' | 'both';
  visibility?: ScrollAreaVisibility;
  className?: string;
  viewportClassName?: string;
  viewportRef?: React.Ref<HTMLDivElement>;
}

export default function ScrollArea({
  children,
  style,
  viewportStyle,
  autoSize = false,
  axis = 'y',
  visibility = 'auto',
  className = '',
  viewportClassName = '',
  viewportRef,
}: ScrollAreaProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const setViewportRef = useCallback((element: HTMLDivElement | null) => {
    (innerRef as React.MutableRefObject<HTMLDivElement | null>).current = element;
    if (typeof viewportRef === 'function') viewportRef(element);
    else if (viewportRef) (viewportRef as React.MutableRefObject<HTMLDivElement | null>).current = element;
  }, [viewportRef]);

  useEffect(() => {
    const frame = outerRef.current, viewport = innerRef.current;
    if (frame && viewport) {
      return attachScrollArea(frame, viewport, { axis, visibility, observeContent: true, measureOnMount: false });
    }
  }, [axis, visibility]);

  const overflowY = axis === 'x' ? 'hidden' : 'scroll';
  const overflowX = axis === 'y' ? 'hidden' : 'scroll';

  return (
    <div
      ref={outerRef}
      className={['ui-scroll-area', 'ui-scroll-container', className].filter(Boolean).join(' ')}
      data-auto-size={autoSize ? '' : undefined}
      style={style}
    >
      <div
        ref={setViewportRef}
        className={['ui-managed-viewport', 'ui-scroll-viewport', viewportClassName].filter(Boolean).join(' ')}
        data-axis={axis}
        style={{
          ...viewportStyle,
          overflowY,
          overflowX,
        }}
      >
        {children}
      </div>
    </div>
  );
}
