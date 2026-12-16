/** Mounts the browser accordion in React and forwards summary and open. */

import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useControlBinding, useNativeControl } from './useNativeControl';
import { createPortal } from 'react-dom';
import { attachAccordion, createAccordionGroup, type AccordionGroupItem, type AccordionGroupSettings, type AccordionSettings } from '../../dom/accordion';
import { useContentSlots, usePortalSlots } from './useContentSlots';

export interface AccordionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  summary: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  disabled?: boolean;
  headerActions?: ReactNode;
  arrowPosition?: AccordionSettings['arrowPosition'];
}
const keys = ['summary', 'content', 'actions'] as const;
export function Accordion({
  summary,
  children,
  headerActions,
  arrowPosition,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  className,
  ...props
}: AccordionProps) {
  const root = useRef<HTMLDivElement>(null);
  const slots = useContentSlots(root, keys);
  useNativeControl(attachAccordion, {
    summary: slots.summary ?? '',
    content: slots.content,
    headerActions: headerActions == null ? undefined : slots.actions,
    arrowPosition,
    open,
    defaultOpen,
    onOpenChange,
    disabled,
    className,
  }, root);
  return (
    <>
      <div {...props} ref={root} />
      {slots.summary && createPortal(summary, slots.summary)}
      {slots.content && createPortal(children, slots.content)}
      {slots.actions && headerActions != null && createPortal(headerActions, slots.actions)}
    </>
  );
}

export interface AccordionGroupEntry extends Omit<AccordionGroupItem, 'summary' | 'content' | 'headerActions'> {
  summary: ReactNode;
  content?: ReactNode;
  headerActions?: ReactNode;
}

export interface AccordionGroupProps extends Omit<AccordionGroupSettings, 'items' | 'onExpandedChange'> {
  items: readonly AccordionGroupEntry[];
  onExpandedChange?(ids: ReadonlySet<string>, item: AccordionGroupEntry): void;
}

export function AccordionGroup({ items, onExpandedChange, ...props }: AccordionGroupProps) {
  const root = useRef<HTMLDivElement>(null);
  const binding = useControlBinding(createAccordionGroup);
  const slots = usePortalSlots();
  useLayoutEffect(() => {
    const element = root.current!;
    slots.sync(element.ownerDocument, (slot, host) => {
      binding.render(element, {
        ...props,
        items: items.map(item => ({
          ...item,
          summary: slot('summary:' + item.id, item.summary) ?? '',
          content: slot('content:' + item.id, item.content),
          headerActions: item.headerActions == null ? undefined : host('actions:' + item.id),
        })),
        onExpandedChange(ids, item) {
          const entry = items.find(entry => entry.id === item.id);
          if (entry) onExpandedChange?.(ids, entry);
        },
      });
    });
  });
  return (
    <>
      <div ref={root} />
      {items.flatMap(item => [
        slots.portal('summary:' + item.id, item.summary),
        slots.portal('content:' + item.id, item.content),
        slots.portal('actions:' + item.id, item.headerActions),
      ])}
    </>
  );
}
