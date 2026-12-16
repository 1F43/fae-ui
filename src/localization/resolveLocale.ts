/** Provides supported languages and language for resolve locale. */

import { createLocaleResolver } from '@fae-suite/core/locale';

export const supportedLanguages = ['en', 'fr', 'es', 'de', 'zh'] as const;
export type Language = typeof supportedLanguages[number];

export const resolveLocale = createLocaleResolver(supportedLanguages, 'en');
