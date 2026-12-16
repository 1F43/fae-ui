/** Binds React button props to the browser action button and cleans up its handlers. */

import { useCallback, useImperativeHandle, type ForwardedRef } from 'react';
import { useNativeControl } from './useNativeControl';
import { attachActionButton, type ActionButtonSettings, type ButtonKind } from '../../dom/actionButton';

export function useActionButton(
  kind: ButtonKind,
  settings: ActionButtonSettings,
  forwarded?: ForwardedRef<HTMLButtonElement>,
) {
  const attach = useCallback((button: HTMLButtonElement, next: ActionButtonSettings) =>
    attachActionButton(button, kind, next, false), [kind]);
  const root = useNativeControl(attach, settings);
  useImperativeHandle(forwarded, () => root.current!, [root]);
  return root;
}
