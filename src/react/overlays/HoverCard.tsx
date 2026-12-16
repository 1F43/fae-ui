/** Mounts the browser hover card in React and forwards trigger and children. */

import { type HTMLAttributes, type ReactNode } from 'react';
import { attachHoverCard } from '../../dom/surfaces';
import { useNativeControl } from '../controls/useNativeControl';
import { useSlot } from '../controls/nativeSlots';
export interface HoverCardProps extends HTMLAttributes<HTMLDivElement> {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
}
export function HoverCard({ trigger, children, align, className, ...attrs }: HoverCardProps) {
  const anchor = useSlot(),
    body = useSlot();
  const ref = useNativeControl(attachHoverCard, {
    trigger: anchor.node ?? '',
    content: body.node ?? '',
    align,
    className,
  });
  return (
    <>
      <div
        {...attrs}
        ref={(el) => {
          ref.current = el;
          anchor.ref(el);
          body.ref(el);
        }}
      />
      {anchor.render(trigger)}
      {body.render(children)}
    </>
  );
}
