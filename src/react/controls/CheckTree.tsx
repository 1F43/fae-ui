/** Mounts the browser check tree in React and forwards ID and children. */

import { useLayoutEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { useControlBinding } from './useNativeControl';
import { createPortal } from 'react-dom';
import { attachCheckTree, type CheckTreeSettings, type TreeNode } from '../../dom/checkTree';

export interface CheckTreeNode {
  id: string;
  label: ReactNode;
  children?: readonly CheckTreeNode[];
  disabled?: boolean;
}

export interface CheckTreeProps extends Omit<CheckTreeSettings, 'nodes'> {
  nodes: readonly CheckTreeNode[];
}

export function CheckTree(props: CheckTreeProps) {
  const root = useRef<HTMLDivElement>(null);
  const binding = useControlBinding(attachCheckTree);
  const [, redraw] = useReducer((n) => n + 1, 0);
  const slots = useRef(new Map<string, HTMLElement>());
  const model = useMemo(
    () => ({
      nodes: props.nodes,
      native: undefined as TreeNode[] | undefined,
      labels: new Map<string, ReactNode>(),
    }),
    [props.nodes],
  );
  useLayoutEffect(() => {
    if (!model.native) {
      function convert(node: CheckTreeNode): TreeNode {
        let label: string | Node;
        if (typeof node.label === 'string') label = node.label;
        else {
          const host = slots.current.get(node.id) ?? root.current!.ownerDocument.createElement('span');
          host.style.display = 'contents';
          slots.current.set(node.id, host);
          model.labels.set(node.id, node.label);
          label = host;
        }
        return { ...node, label, children: node.children?.map(convert) };
      }
      model.native = model.nodes.map(convert);
      for (const id of slots.current.keys()) if (!model.labels.has(id)) slots.current.delete(id);
      if (model.labels.size) redraw();
    }
    const settings = { ...props, nodes: model.native };
    binding.render(root.current, settings);
  }, [binding, props, model]);
  return (
    <>
      <div ref={root} />
      {[...model.labels].map(([id, label]) => createPortal(label, slots.current.get(id)!, id))}
    </>
  );
}
