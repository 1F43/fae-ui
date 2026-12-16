/** Mounts the browser copyable label in React and connects it to the component lifecycle. */

import { useRef, type ReactNode } from 'react';
import { useNativeControl } from './useNativeControl';
import { createPortal } from 'react-dom';
import { useContentSlots } from './useContentSlots';
import { useLocale } from '../localization';
import { attachCopyableLabel, type CopyableLabelSettings } from '../../dom/copyableLabel';
import '../../styles/CopyableLabel.css';
import '../../styles/Tooltip.css';
const keys = ['content'] as const;
export function CopyableLabel({
  children,
  ...props
}: Omit<CopyableLabelSettings, 'content' | 't'> & { children: ReactNode }) {
  const { t } = useLocale();
  const root = useRef<HTMLButtonElement>(null);
  const slots = useContentSlots(root, keys);
  useNativeControl(attachCopyableLabel, { ...props, t, content: slots.content }, root);
  return (
    <>
      <button type="button" ref={root} />
      {slots.content && createPortal(children, slots.content)}
    </>
  );
}
