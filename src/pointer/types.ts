/** The part of a pointer event `PointerUtils.offset` reads; a DOM `PointerEvent` fits as is. */
type TPointerPosition = {
	/** Horizontal position in the viewport. */
	readonly clientX: number;
	/** Vertical position in the viewport. */
	readonly clientY: number;
};

/** Options of `PointerUtils.drag`. */
type TPointerDragOptions = {
	/** Element that moves; measured when a drag starts so the `Drag` keeps all of it inside its bounds. Default: the handle itself. */
	readonly target?: Element;
	/** CSS selector of descendants that must not start a drag. Default: form fields, buttons, links, editable content and `[data-no-drag]`. */
	readonly ignore?: string;
};

export type { TPointerPosition, TPointerDragOptions };
