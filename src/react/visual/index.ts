/** Re-exports hint message, horizontal overflow scroller, and splitter through a single module for consumers. */

import '../../theme.css';

export { HintMessage, PanelHintMessage, type HintMessageTone } from './HintMessage';
export { HorizontalOverflowScroller, type HorizontalOverflowScrollerProps } from './HorizontalOverflowScroller';
export { Splitter, type SplitterProps } from './Splitter';
export { SPLITTER_THICKNESS } from '../../splitter/presentation';
export * from './Icons';
export {
  default as ScrollArea, type ScrollAreaProps,
  default as ScrollContainer, type ScrollAreaProps as ScrollContainerProps,
} from './ScrollArea';
export { SlimLoader, type SlimLoaderProps } from './SlimLoader';
export { Spinner, type SpinnerProps } from './Spinner';
