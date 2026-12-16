/** Provides numeric constraints, nearest, and tolerance for numeric validation. */

export interface NumericConstraints {
  min?: number;
  max?: number;
  step?: number;
}

/** Message keys shared by numeric editors; callers translate them in their locale. */
export function numericValidationError(value: unknown, { min, max, step }: NumericConstraints): string | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Enter a valid number.';
  if ((min !== undefined && value < min) || (max !== undefined && value > max)) {
    return 'Value is outside the allowed range.';
  }
  if (step !== undefined) {
    const base = min ?? 0;
    const nearest = base + Math.round((value - base) / step) * step;
    const tolerance = Number.EPSILON * Math.max(1, Math.abs(value), Math.abs(base), Math.abs(step)) * 8;
    if (!Number.isFinite(step) || step <= 0 || !Number.isFinite(nearest) || Math.abs(value - nearest) > tolerance) {
      return 'Value does not match the allowed step.';
    }
  }
  return undefined;
}
