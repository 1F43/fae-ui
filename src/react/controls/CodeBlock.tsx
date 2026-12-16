/** Mounts the browser code block in React and forwards preview. */

import { useCallback, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { attachCodeBlock, type CodeBlockSettings } from '../../dom/codeBlock';
import { useLocale } from '../localization';
import { useNativeControl } from './useNativeControl';
import '@fae-suite/core/scroll.css';
import '../../styles/CodeBlock.css';

export interface CodeBlockProps extends Omit<CodeBlockSettings, 'preview'> {
  preview?: ReactNode | CodeBlockSettings['preview'];
}
export function CodeBlock(props: CodeBlockProps) {
  const { t } = useLocale();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const mount = useCallback((node: HTMLElement) => {
    setHost(node.appendChild(node.ownerDocument.createElement('div')));
    return () => setHost(null);
  }, []);
  const { preview, ...settings } = props;
  const content = typeof preview === 'function' ? null : preview;
  const ref = useNativeControl<HTMLDivElement, CodeBlockSettings>(attachCodeBlock, {
    ...settings, preview: typeof preview === 'function' ? preview : content != null && content !== false && mount,
    t: props.t ?? (props.localeScope || props.messages ? undefined : t),
  });
  return <><div ref={ref} />{host && createPortal(content, host)}</>;
}
