import type { Drag, TOrientation } from '@lotexiu/typescript';
import { GestureUtils } from '../gesture/utils';
import type { TPointerDragOptions, TPointerPosition } from './types';

/** Pointer helpers: clicks outside overlays, positions along a slider track and dragging elements. */
class PointerUtils {
	/**
	 * Calls `handler` on a pointer down outside every element `inside` returns — wire it to a control's `interactOutside`
	 * (`Dialog`, `Popover`, `Menu`, `Select`, `Combobox`). Returns the function that stops listening.
	 */
	static onOutside(inside: () => readonly (Element | null | undefined)[], handler: () => void, target: Document = document): () => void {
		const listener = (event: Event) => {
			const node = event.target as Node | null;
			if (node !== null && inside().some((element) => element?.contains(node))) return;
			handler();
		};
		target.addEventListener('pointerdown', listener, true);
		return () => target.removeEventListener('pointerdown', listener, true);
	}

	/**
	 * Distance of the pointer from the start of `track` along its axis, and the track length — the two numbers
	 * `Slider.pointerDown`/`pointerMove` take.
	 * @example
	 * volume.pointerDown(...PointerUtils.offset(event, trackElement))
	 */
	static offset(position: TPointerPosition, track: Element, orientation: TOrientation = 'horizontal'): [offset: number, length: number] {
		const bounds = track.getBoundingClientRect();
		return orientation === 'vertical' ? [position.clientY - bounds.top, bounds.height] : [position.clientX - bounds.left, bounds.width];
	}
	/**
	 * Lets the pointer move a `Drag` by grabbing `handle`: measures `options.target` for the drag's size, captures the pointer so the
	 * drag survives leaving the handle, applies at most one move per animation frame and a final one on release. Touch scrolling is
	 * turned off on the handle while attached. The drag's value and bounds must use the same coordinates as the pointer (the viewport).
	 * Returns the function that detaches everything.
	 * @example
	 * const stop = PointerUtils.drag(titleBar, windowFrame, { target: windowElement })
	 */
	static drag(handle: HTMLElement, drag: Drag, options: TPointerDragOptions = {}): () => void {
		const { target = handle, ignore } = options;
		return GestureUtils.track(
			handle,
			{
				start: (point) => {
					const { width, height } = target.getBoundingClientRect();
					drag.size.set({ width, height });
					return drag.pointerDown(point);
				},
				move: drag.pointerMove,
				end: drag.pointerUp,
			},
			{ ignore }
		);
	}
}

export { PointerUtils };
