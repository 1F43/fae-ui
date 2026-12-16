/** Provides messages, translator, and entries for locale. */

import { createMessageFormatter, type Messages, type Translator } from '@fae-suite/core/locale';
import { resolveLocale, supportedLanguages, type Language } from './resolveLocale';
import { controlMessages } from './controlMessages';

export { resolveLocale, supportedLanguages, type Language };
export type { Messages, MessageParameters, Translator } from '@fae-suite/core/locale';

const entries: Record<string, readonly string[]> = controlMessages;
const makeMessages = (index: number): Messages => Object.freeze(Object.fromEntries(
  Object.entries(entries).map(([key, values]) => [key, index < 0 ? key : values[index]]),
));

/** English source messages are stable keys; every bundled language covers the same keys. */
export const messages: Readonly<Record<Language, Messages>> = Object.freeze({
  en: makeMessages(-1), fr: makeMessages(0), es: makeMessages(1), de: makeMessages(2), zh: makeMessages(3),
});

const catalogs = new Map(supportedLanguages.map(language => [
  language, new Map(Object.entries(messages[language]).filter((entry): entry is [string, string] => entry[1] !== undefined)),
]));

export function createTranslator(requested = 'en', overrides?: Messages): Translator {
  return createMessageFormatter(catalogs.get(resolveLocale(requested).language)!, overrides);
}
