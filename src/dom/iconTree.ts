/** Builds reusable SVG shape and fragment descriptions independently of the rendering framework. */

export interface IconTree {
  tag: string;
  attrs: Record<string, unknown> | null;
  children: (IconTree | string)[];
}
export const fragment = 'fragment';
export function shape(tag: string, attrs: IconTree['attrs'], ...children: (IconTree | string)[]): IconTree {
  return { tag, attrs, children };
}
