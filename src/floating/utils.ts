import type { Popover, TRect } from '@lotexiu/typescript';
import { FocusUtils } from '../focus/utils';

/** Measures elements and keeps popovers placed against their anchors. */
class FloatingUtils {
	/** The element's box in viewport coordinates. */
	static rectOf(element: Element): TRect {
		const bounds = element.getBoundingClientRect();
		return { x: bounds.left, y: bounds.top, width: bounds.width, height: bounds.height };
	}

	/** The visible area of the window. */
	static viewport(view: Window = window): TRect {
		return { x: 0, y: 0, width: view.innerWidth, height: view.innerHeight };
	}

	/**
	 * Measures `anchor` and `floating` and calls `popover.place` now, on every resize or scroll of the window and whenever
	 * either element changes size (where `ResizeObserver` exists), so `popover.position()` stays right. Apply the position
	 * with `position: fixed` and `left`/`top`.
	 *
	 * A non-modal popover also takes its place in the Tab order, right after `anchor`, and gives the focus back to it on
	 * release (see `FocusUtils.join`). Returns the function that stops following.
	 */
	static follow(popover: Popover, anchor: Element, floating: Element, view: Window = window): () => void {
		const update = () => {
			const { width, height } = FloatingUtils.rectOf(floating);
			popover.place(FloatingUtils.rectOf(anchor), { width, height }, FloatingUtils.viewport(view));
		};
		update();
		const stopObservingSize = FloatingUtils.#observeSize([anchor, floating], update);
		view.addEventListener('resize', update);
		view.addEventListener('scroll', update, true);
		const leaveTabOrder = popover.modal ? () => {} : FocusUtils.join(floating as HTMLElement, anchor as HTMLElement);
		return () => {
			leaveTabOrder();
			stopObservingSize();
			view.removeEventListener('resize', update);
			view.removeEventListener('scroll', update, true);
		};
	}

	static #observeSize(elements: readonly Element[], onResize: () => void): () => void {
		if (typeof ResizeObserver === 'undefined') return () => {};
		const observer = new ResizeObserver(onResize);
		for (const element of elements) observer.observe(element);
		return () => observer.disconnect();
	}
}

export { FloatingUtils };
