/** Mounts the browser file tree in React and connects it to the component lifecycle. */

import { attachFileTree } from '../../dom/fileTree';
import type { FileTreeSettings } from '../../dom/fileTreeModel';
import { useLocale } from '../localization';
import { useNativeControl } from './useNativeControl';

export type { FileTreeNode, FileTreeDropPosition } from '../../dom/fileTreeModel';
export type FileTreeProps = FileTreeSettings;

export function FileTree(props: FileTreeProps) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, FileTreeProps>(attachFileTree, { ...props, t: props.t ?? t });
  return <div ref={ref} />;
}
