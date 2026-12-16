/** Normalizes filter text and builds a locale-aware matcher for shared search controls. */

export function normalizeGlobalFilter(query: string | undefined, locale: string) {
  return query?.trim().toLocaleLowerCase(locale) ?? '';
}

export function createGlobalFilter(query: string | undefined, locale: string) {
  const term = normalizeGlobalFilter(query, locale);
  return term ? (value: unknown) => String(value ?? '').toLocaleLowerCase(locale).includes(term) : undefined;
}
