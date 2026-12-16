/** Mounts the browser composition in React and forwards subtitle and actions. */

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  createBreadcrumbs, createButtonGroup, createCard, createCollapse, createProgressBar, createSection,
  type BreadcrumbsSettings, type ButtonGroupSettings, type CardSettings,
  type CollapseSettings, type ProgressBarSettings, type SectionSettings,
} from '../../dom';
import { useContentSlots } from './useContentSlots';
import { useNativeControl } from './useNativeControl';

const bodySlot = ['content'] as const;
const sectionSlots = ['content', 'subtitle', 'actions'] as const;
type WithChildren<T> = Omit<T, 'content'> & { children?: ReactNode };

export function ProgressBar(settings: ProgressBarSettings) {
  const ref = useNativeControl<HTMLDivElement, ProgressBarSettings>(createProgressBar, settings);
  return <div ref={ref} />;
}

export function Breadcrumbs(settings: BreadcrumbsSettings) {
  const ref = useNativeControl<HTMLDivElement, BreadcrumbsSettings>(createBreadcrumbs, settings);
  return <div ref={ref} />;
}

export function Card({ children, ...props }: WithChildren<CardSettings>) {
  const host = useRef<HTMLDivElement>(null);
  const { content } = useContentSlots(host, bodySlot);
  useNativeControl(createCard, { ...props, content }, host);
  return <><div ref={host} />{content && createPortal(children, content)}</>;
}

export function ButtonGroup({ children, ...props }: WithChildren<ButtonGroupSettings>) {
  const host = useRef<HTMLDivElement>(null);
  const { content } = useContentSlots(host, bodySlot);
  useNativeControl(createButtonGroup, { ...props, content }, host);
  return <><div ref={host} />{content && createPortal(children, content)}</>;
}

export function Collapse({ children, ...props }: WithChildren<CollapseSettings>) {
  const host = useRef<HTMLDivElement>(null);
  const { content } = useContentSlots(host, bodySlot);
  const [mounted, setMounted] = useState(props.open || props.keepMounted !== false);
  const attach = useCallback((node: HTMLElement, settings: CollapseSettings) =>
    createCollapse(node, settings, setMounted), []);
  useNativeControl(attach, { ...props, content }, host);
  return <><div ref={host} />{content && mounted && createPortal(children, content)}</>;
}

export interface SectionProps extends WithChildren<Omit<SectionSettings, 'subtitle' | 'actions'>> {
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export function Section({ children, subtitle, actions, ...props }: SectionProps) {
  const host = useRef<HTMLDivElement>(null);
  const slots = useContentSlots(host, sectionSlots);
  const [mounted, setMounted] = useState(!props.collapsible || (props.open ?? props.defaultOpen ?? true) || props.keepMounted !== false);
  const attach = useCallback((node: HTMLElement, settings: SectionSettings) =>
    createSection(node, settings, setMounted), []);
  useNativeControl(attach, {
    ...props, content: slots.content, subtitle: subtitle == null ? undefined : slots.subtitle,
    actions: actions == null ? undefined : slots.actions,
  }, host);
  return <>
    <div ref={host} />
    {mounted && slots.content && createPortal(children, slots.content)}
    {slots.subtitle && createPortal(subtitle, slots.subtitle)}
    {slots.actions && createPortal(actions, slots.actions)}
  </>;
}
