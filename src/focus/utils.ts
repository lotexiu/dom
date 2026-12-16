import { FOREIGN_LAYER_SELECTOR, TABBABLE_SELECTOR } from './declarations';

/** Keyboard focus helpers for overlays. */
class FocusUtils {
	static readonly #traps: HTMLElement[] = [];

	/** Elements inside `container` that Tab can reach, in document order (hidden, inert and negative `tabindex` ones left out). */
	static tabbables(container: Element): HTMLElement[] {
		return [...container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)].filter((element) => element.closest('[hidden], [inert]') === null && !element.getAttribute('tabindex')?.startsWith('-'));
	}

	/**
	 * Keeps keyboard focus inside `container`: focuses its first tabbable element (or the container itself), makes Tab and
	 * Shift+Tab cycle inside it, brings Tab back when focus was lost to the page, and returns the function that releases it and
	 * gives the focus back to where it was. With several traps, only the latest one acts. Pair it with a modal `Dialog`.
	 */
	static trap(container: HTMLElement): () => void {
		const owner = container.ownerDocument;
		const previous = owner.activeElement as HTMLElement | null;
		(FocusUtils.tabbables(container)[0] ?? container).focus();
		FocusUtils.#traps.push(container);
		const keepInside = (event: KeyboardEvent) => {
			if (event.key !== 'Tab' || FocusUtils.#traps.at(-1) !== container) return;
			const active = owner.activeElement;
			const outside = active !== null && !container.contains(active);
			if (outside && active !== owner.body && active.closest(FOREIGN_LAYER_SELECTOR) !== null) return;
			const focusable = FocusUtils.tabbables(container);
			if (focusable.length === 0) {
				event.preventDefault();
				container.focus();
				return;
			}
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			const lost = outside || active === null || active === container;
			if (event.shiftKey && (lost || active === first)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && (lost || active === last)) {
				event.preventDefault();
				first.focus();
			}
		};
		owner.addEventListener('keydown', keepInside);
		return () => {
			owner.removeEventListener('keydown', keepInside);
			const index = FocusUtils.#traps.lastIndexOf(container);
			if (index >= 0) FocusUtils.#traps.splice(index, 1);
			previous?.focus?.();
		};
	}
}

export { FocusUtils };
