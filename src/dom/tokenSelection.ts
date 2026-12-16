/** Defines token selection fields for disabled and max selected. */

export interface TokenSettings {
  label: string;
  value: readonly string[];
  onChange(value: string[]): void;
  disabled?: boolean;
  maxSelected?: number;
}

export function selectionLimit(settings: TokenSettings) {
  return settings.maxSelected === undefined || !Number.isFinite(settings.maxSelected)
    ? Infinity
    : Math.max(0, Math.trunc(settings.maxSelected));
}

export function appendTokens(settings: TokenSettings, values: readonly string[]) {
  const next = [...settings.value];
  const seen = new Set(next);
  const limit = selectionLimit(settings);
  for (const value of values) {
    if (next.length >= limit) break;
    if (!value || seen.has(value)) continue;
    seen.add(value);
    next.push(value);
  }
  if (next.length !== settings.value.length) settings.onChange(next);
}
