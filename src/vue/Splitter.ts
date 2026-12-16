/** Wraps the resizable splitter for Vue. */

import { defineComponent, h, type PropType } from 'vue';
import { bindControlHost } from './settingsComponent';
import { createSplitter, type StandaloneSplitterOptions } from '../splitter/createSplitter';

export const Splitter = defineComponent({
  name: 'Splitter',
  props: {
    options: { type: Object as PropType<StandaloneSplitterOptions>, required: true },
  },
  setup(props) {
    const host = bindControlHost(createSplitter, () => ({ ...props.options }));
    return () => h('span', { ref: host, style: { display: 'contents' } });
  },
});
