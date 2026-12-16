/** Shares the UI locale and message overrides with nested React controls. */

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { LocaleScope } from '@fae-suite/core/locale';
import { createTranslator, resolveLocale, type Language, type Messages, type Translator } from '../../localization/locale';

export interface LocaleContextValue {
  locale: string;
  language: Language;
  t: Translator;
  messages?: Messages;
}

const LocaleContext = createContext<LocaleContextValue>({
  ...resolveLocale(), t: createTranslator(),
});

export interface LocaleProviderProps {
  /** Controlled by the consuming app. Omitted nested providers inherit their parent's locale. */
  locale?: string;
  localeScope?: LocaleScope;
  /** Optional translated overrides for this provider's selected language. */
  messages?: Messages;
  children?: ReactNode;
}

export function LocaleProvider({ locale, localeScope, messages, children }: LocaleProviderProps) {
  const parent = useContext(LocaleContext);
  const subscribe = useCallback((notify: () => void) => localeScope?.subscribe(notify) ?? (() => {}), [localeScope]);
  const snapshot = () => locale ?? localeScope?.locale ?? parent.locale;
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  const value = useMemo(() => ({
    ...resolveLocale(current),
    t: createTranslator(current, messages),
    messages,
  }), [current, messages]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Includes portal children; independent React roots need their own provider. */
export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
