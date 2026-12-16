/** Adapts a browser control factory to Vue props and the component lifecycle. */

import { defineComponent, h, onBeforeUnmount, shallowRef, watchEffect, type PropType } from 'vue';
import { bindControl, type ControlFactory } from '../dom/control';

export function bindControlHost<S>(mount: ControlFactory<S>, read: () => S) {
  const host = shallowRef<HTMLElement>();
  const binding = bindControl(mount);
  watchEffect(() => {
    if (host.value) binding.render(host.value, read());
    else binding.dispose();
  }, { flush: 'post' });
  onBeforeUnmount(binding.dispose);
  return host;
}

export function settingsComponent<S extends object>(name: string, mount: ControlFactory<S>) {
  return defineComponent({
    name,
    props: { settings: { type: Object as PropType<S>, required: true } },
    setup(props) {
      const host = bindControlHost(mount, () => props.settings as S);
      return () => h('div', { ref: host });
    },
  });
}
