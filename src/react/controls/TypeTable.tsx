/** Mounts the browser type table in React and connects it to the component lifecycle. */

import { createTypeTable, type TypeTableSettings } from '../../dom/typeTable';
import { useNativeControl } from './useNativeControl';

export type TypeTableProps = TypeTableSettings;
export type { TypeTableRow } from '../../dom/typeTable';

export function TypeTable(props: TypeTableProps) {
  const ref = useNativeControl<HTMLDivElement, TypeTableProps>(createTypeTable, props);
  return <div ref={ref} />;
}
