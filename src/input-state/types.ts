import type { KeyboardState, MouseState } from '@lotexiu/typescript';

/** Options of `InputStateUtils.bind`. */
type TInputStateOptions = {
	/** Receives `event.code` of every key pressed while the element has focus. */
	readonly keyboard?: KeyboardState<string>;
	/** Receives the pointer position (relative to the element, rounded) and the pressed buttons (`event.button` numbering). */
	readonly mouse?: MouseState<number>;
	/** Keys left to the browser, like `Tab` so focus can leave. Default `['Tab']`. */
	readonly passKeys?: readonly string[];
	/** Cancel the browser's own reaction to captured keys and to the context menu. Default `true`. */
	readonly preventDefault?: boolean;
};

export type { TInputStateOptions };
