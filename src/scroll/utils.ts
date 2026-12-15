import type { Virtualizer } from '@lotexiu/typescript';
import type { TVirtualizeOptions } from './types';

/** Scroll helpers. */
class ScrollUtils {
	/**
	 * Keeps a `Virtualizer` in step with a scroll container: its scroll position (on every scroll) and its visible length (now and when
	 * it resizes, where `ResizeObserver` exists). Returns the function that stops following it.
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
		return () => {
			observer?.disconnect();
			container.removeEventListener('scroll', follow);
		};
	}
}

export { ScrollUtils };
