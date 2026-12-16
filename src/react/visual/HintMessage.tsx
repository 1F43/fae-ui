/** Mounts the browser hint message in React and forwards children and tone. */

import type { CSSProperties, ReactNode } from 'react';
import { attachHintMessage } from '../../dom/surfaces';
import { useNativeControl } from '../controls/useNativeControl';
import { useSlot } from '../controls/nativeSlots';
export type HintMessageTone = 'info' | 'success' | 'warning' | 'error';
interface HintMessageProps {
  children: ReactNode;
  tone?: HintMessageTone;
  className?: string;
  style?: CSSProperties;
  announce?: boolean;
}
export function HintMessage({ children, tone = 'info', className, style, announce }: HintMessageProps) {
  const body = useSlot();
  const ref = useNativeControl(attachHintMessage, { content: body.node ?? '', tone, className, announce });
  return (
    <>
      <div
        style={style}
        ref={(el) => {
          ref.current = el;
          body.ref(el);
        }}
      />
      {body.render(children)}
    </>
  );
}
export function PanelHintMessage({ children, tone, className, style, announce }: HintMessageProps) {
  return (
    <div className={['app-panel-hint', className].filter(Boolean).join(' ')} style={style}>
      <HintMessage tone={tone} announce={announce}>
        {children}
      </HintMessage>
    </div>
  );
}
