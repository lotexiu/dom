import type { TPoint } from '@lotexiu/typescript';

/** What a pointer gesture does with the pointer's positions (viewport coordinates). */
type TPointerGesture = {
	/** Called on the press; return `false` to refuse and let the event through. */
	start(point: TPoint): boolean;
	/** Called with the latest position, at most once per animation frame. */
	move(point: TPoint): void;
	/** Called on release, cancel or detach, after a final `move`. `cancelled` is `true` when the pointer was not released (cancelled, lost or detached). */
	end(cancelled: boolean): void;
};

/** Options of `GestureUtils.track`. */
type TGestureOptions = {
	/** CSS selector of descendants that must not start a gesture. Default: form fields, buttons, links, editable content and `[data-no-drag]`. */
	readonly ignore?: string;
};

export type { TPointerGesture, TGestureOptions };
