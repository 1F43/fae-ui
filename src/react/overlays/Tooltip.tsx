/** Mounts the browser tooltip in React and forwards content and content class name. */

import { createContext, useContext, useState } from 'react';
import type { ReactNode, HTMLAttributes } from 'react';
import { useNativeControl } from '../controls/useNativeControl';
import { useSlot } from '../controls/nativeSlots';
import { createTooltipDelayScope, attachRichTooltip } from '../../dom/richTooltip';
import '../../styles/Tooltip.css';
const TooltipScope = createContext<ReturnType<typeof createTooltipDelayScope> | undefined>(undefined);
export function TooltipProvider({ children }: { children: ReactNode }) {
  const [scope] = useState(createTooltipDelayScope);
  return <TooltipScope.Provider value={scope}>{children}</TooltipScope.Provider>;
}
export interface TooltipContentProps {
  content?: ReactNode;
  contentClassName?: string;
  children: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  sideOffset?: number;
  delayDuration?: number;
  disableHoverableContent?: boolean;
  disabled?: boolean;
  overflowOnly?: false;
}

export interface TooltipOverflowRegionProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Enables delegated overflow detection for descendants marked with `data-tooltip-overflow`. */
  overflowOnly: true;
  /** Delay before a pointer-triggered tooltip opens. Keyboard focus opens immediately. */
  delayDuration?: number;
}

export type TooltipProps = TooltipContentProps | TooltipOverflowRegionProps;

function Explicit({
  children,
  content,
  disabled,
  side,
  sideOffset,
  delayDuration,
  disableHoverableContent,
  contentClassName,
}: TooltipContentProps) {
  const slot = useSlot(),
    delayScope = useContext(TooltipScope);
  const ref = useNativeControl(attachRichTooltip, {
    delayScope,
    content: typeof content === 'string' ? content : content ? (slot.node ?? undefined) : undefined,
    disabled,
    side,
    sideOffset,
    delayDuration,
    disableHoverableContent,
    contentClassName,
  });
  return (
    <>
      <span
        style={{ display: 'contents' }}
        ref={(el) => {
          ref.current = el;
          slot.ref(el);
        }}
      >
        {children}
      </span>
      {typeof content === 'string' ? null : slot.render(content)}
    </>
  );
}
function Overflow({ children, overflowOnly, delayDuration, ...attrs }: TooltipOverflowRegionProps) {
  const ref = useNativeControl(attachRichTooltip, { overflowOnly, delayDuration });
  return (
    <div
      {...attrs}
      ref={(el) => {
        ref.current = el;
      }}
    >
      {children}
    </div>
  );
}
export function Tooltip(props: TooltipProps) {
  return props.overflowOnly ? <Overflow {...props} /> : <Explicit {...props} />;
}
