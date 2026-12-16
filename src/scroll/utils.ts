import type { Virtualizer } from '@lotexiu/typescript';
import type { TVirtualizeOptions } from './types';

/** Scroll helpers. */
class ScrollUtils {
	/**
	 * Keeps a `Virtualizer` in step with a scroll container, both ways: its scroll position (on every scroll, and back to the container
	 * when `scrollToIndex` or `scroll` change it) and its visible length (now and when it resizes, where `ResizeObserver` exists).
	 * Returns the function that stops following it.
	 * @example
	 * const stop = ScrollUtils.virtualize(listElement, rows)
	 */
	static virtualize(container: HTMLElement, virtualizer: Virtualizer, options: TVirtualizeOptions = {}): () => void {
		const horizontal = options.orientation === 'horizontal';
		const follow = () => virtualizer.scroll(horizontal ? container.scrollLeft : container.scrollTop);
		const measure = () => virtualizer.resize(horizontal ? container.clientWidth : container.clientHeight);
		follow();
		measure();
		const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
		observer?.observe(container);
		container.addEventListener('scroll', follow, { passive: true });
		const stopMoving = virtualizer.scrollOffset.subscribe((offset) => {
			const property = horizontal ? 'scrollLeft' : 'scrollTop';
			if (Math.abs(container[property] - offset) >= 1) container[property] = offset;
		});
		return () => {
			stopMoving();
			observer?.disconnect();
			container.removeEventListener('scroll', follow);
		};
	}
}

export { ScrollUtils };
