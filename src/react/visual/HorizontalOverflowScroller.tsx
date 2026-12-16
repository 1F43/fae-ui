/** Renders horizontal overflow scroller in React and forwards click and horizontal overflow viewport events to the caller. */

import { DropdownChevron } from '../controls/DropdownChevron';
import { bindOverflow } from '../../dom/horizontalOverflowScroller';
import { horizontalScrollArrows, scrollHorizontalBy } from '@fae-suite/core/scroll';
import React, { useLayoutEffect, useRef, useState, type AriaRole, type CSSProperties } from 'react';
import '../../styles/HorizontalOverflowScroller.css';
import { useLocale } from '../localization';

export interface HorizontalOverflowScrollerProps {
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
  viewportClassName?: string;
  viewportStyle?: CSSProperties;
  contentClassName?: string;
  contentStyle?: CSSProperties;
  contentRole?: AriaRole;
  contentRef?: React.RefObject<HTMLDivElement | null>;
  contentAriaLabel?: string;
  scrollStep?: number;
  scrollBehavior?: ScrollBehavior;
  leftAriaLabel?: string;
  rightAriaLabel?: string;
}

const initialOverflow = { canScrollLeft: false, canScrollRight: false };

/** Horizontal overflow with visible, keyboard-operable navigation affordances. */
export function HorizontalOverflowScroller({
  children,
  className,
  style,
  viewportClassName,
  viewportStyle,
  contentClassName,
  contentStyle,
  contentRole,
  contentRef: suppliedContentRef,
  contentAriaLabel,
  scrollStep = 120,
  scrollBehavior = 'smooth',
  leftAriaLabel: providedLeftAriaLabel,
  rightAriaLabel: providedRightAriaLabel,
}: HorizontalOverflowScrollerProps) {
  const { t } = useLocale();
  const leftAriaLabel = providedLeftAriaLabel ?? t('Scroll left');
  const rightAriaLabel = providedRightAriaLabel ?? t('Scroll right');
  const viewportRef = useRef<HTMLDivElement>(null);
  const fallbackContentRef = useRef<HTMLDivElement>(null);
  const contentRef = suppliedContentRef ?? fallbackContentRef;
  const [overflow, setOverflow] = useState(initialOverflow);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;
    return bindOverflow(viewport.parentElement!, viewport, content, (next) =>
      setOverflow((current) =>
        current.canScrollLeft === next.canScrollLeft && current.canScrollRight === next.canScrollRight
          ? current
          : next,
      ),
    );
  }, [contentRef]);

  const button = (side: keyof typeof horizontalScrollArrows, label: string) => {
    const arrow = horizontalScrollArrows[side];
    return (
      <button
        type="button"
        className={arrow.className}
        aria-label={label}
        onClick={() => {
          if (viewportRef.current)
            scrollHorizontalBy(viewportRef.current, arrow.sign * scrollStep, scrollBehavior);
        }}
      >
        <DropdownChevron direction={side} />
      </button>
    );
  };
  const rootClassName = ['ui-horizontal-overflow-scroller ui-horizontal-overflow-scroller--overlay-arrows', className].filter(Boolean).join(' ');
  const resolvedViewportClassName = ['ui-horizontal-overflow-scroller__viewport', 'ui-scroll-viewport', viewportClassName]
    .filter(Boolean)
    .join(' ');
  const resolvedContentClassName = ['ui-horizontal-overflow-scroller__content', contentClassName]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClassName} style={style}>
      {overflow.canScrollLeft && button('left', leftAriaLabel)}
      <div
        ref={viewportRef}
        className={resolvedViewportClassName}
        data-horizontal-overflow-viewport="true"
        style={viewportStyle}
      >
        <div
          ref={contentRef}
          className={resolvedContentClassName}
          style={contentStyle}
          role={contentRole}
          aria-label={contentAriaLabel}
        >
          {children}
        </div>
      </div>
      {overflow.canScrollRight && button('right', rightAriaLabel)}
    </div>
  );
}
