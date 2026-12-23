/**
 * Runs work only while an element can be seen. An element is out of sight when it, or something around it, is `display: none` (a minimized
 * window, a closed tab) or is scrolled out; being covered by another element does not count.
 */
class VisibilityUtils {
	/**
	 * Calls `start` whenever `element` comes into sight and the function it returned whenever it goes out, so a drawing loop costs nothing
	 * while nobody sees it. Keep simulations, audio and anything whose state matters outside of it. Where `IntersectionObserver` does not
	 * exist it starts right away and stays on. Returns the function that stops everything.
	 * @example
	 * const stop = VisibilityUtils.whileVisible(clockElement, () => {
	 * 	const timer = setInterval(drawClock, 1000)
	 * 	return () => clearInterval(timer)
	 * })
	 */
	static whileVisible(element: Element, start: () => () => void): () => void {
		if (typeof IntersectionObserver === 'undefined') return start();
		let stop: (() => void) | undefined;
		const pause = () => {
			stop?.();
			stop = undefined;
		};
		const observer = new IntersectionObserver((entries) => {
			if (entries.at(-1)?.isIntersecting !== true) pause();
			else stop ??= start();
		});
		observer.observe(element);
		return () => {
			observer.disconnect();
			pause();
		};
	}

	/**
	 * Calls `run` once, the first time `element` is in sight: the moment to measure something that may be created hidden. Where
	 * `IntersectionObserver` does not exist it runs right away. Returns the function that gives up waiting.
	 * @example
	 * const stop = VisibilityUtils.whenVisible(mapElement, () => map.fit(mapSize, viewportSize))
	 */
	static whenVisible(element: Element, run: () => void): () => void {
		if (typeof IntersectionObserver === 'undefined') {
			run();
			return () => {};
		}
		const observer = new IntersectionObserver((entries) => {
			if (entries.at(-1)?.isIntersecting !== true) return;
			observer.disconnect();
			run();
		});
		observer.observe(element);
		return () => observer.disconnect();
	}
}

export { VisibilityUtils };
