import { AUTOFOCUS_SELECTOR, FOREIGN_LAYER_SELECTOR, TABBABLE_SELECTOR } from './declarations';

/** Keyboard focus helpers for overlays. */
class FocusUtils {
	static readonly #traps: HTMLElement[] = [];

	/** Elements inside `container` that Tab can reach, in document order (hidden, not rendered, inert and negative `tabindex` ones left out). */
	static tabbables(container: Element): HTMLElement[] {
		return [...container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)].filter((element) => element.closest('[hidden], [inert]') === null && !element.getAttribute('tabindex')?.startsWith('-') && FocusUtils.#isRendered(element));
	}

	/**
	 * Puts `content` right after `opener` in the Tab order, wherever it is in the document (an overlay is usually moved to the
	 * end of the body): Tab on the opener enters it, Tab on its last element goes on to what comes after the opener, and
	 * Shift+Tab on its first element goes back to the opener. The focus only moves in by itself when an element of `content` is
	 * marked with `autofocus` or `data-autofocus`. Returns the function that undoes it and gives the focus back to the opener
	 * when it was inside. For non-modal overlays; a modal one uses `trap`.
	 */
	static join(content: HTMLElement, opener: HTMLElement): () => void {
		const owner = opener.ownerDocument;
		if (!content.contains(owner.activeElement)) FocusUtils.#marked(content)?.focus({ preventScroll: true });
		let inside = content.contains(owner.activeElement);
		const noteFocus = (event: FocusEvent) => {
			inside = content.contains(event.target as Node);
		};
		const handleTab = (event: KeyboardEvent) => {
			if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
			const target = FocusUtils.#neighbor(content, opener, owner.activeElement, event.shiftKey);
			if (target === undefined) return;
			event.preventDefault();
			target.focus();
		};
		owner.addEventListener('focusin', noteFocus);
		owner.addEventListener('keydown', handleTab, true);
		return () => {
			owner.removeEventListener('focusin', noteFocus);
			owner.removeEventListener('keydown', handleTab, true);
			if (inside) opener.focus();
		};
	}

	/**
	 * Keeps keyboard focus inside `container`: focuses the element marked with `autofocus` or `data-autofocus`, or else the
	 * first tabbable one (or the container itself), makes Tab and Shift+Tab cycle inside it, brings Tab back when focus was lost
	 * to the page, and returns the function that releases it and gives the focus back to `returnTo`. With several traps, only
	 * the latest one acts. Pair it with a modal `Dialog`.
	 *
	 * Focus that is already inside stays where it is. In that case pass `returnTo`, the element focused before `container`
	 * showed up: by default it is the one focused now.
	 */
	static trap(container: HTMLElement, returnTo: Element | null = container.ownerDocument.activeElement): () => void {
		const owner = container.ownerDocument;
		if (!FocusUtils.#holdsFocus(container)) (FocusUtils.#marked(container) ?? FocusUtils.tabbables(container)[0] ?? container).focus();
		FocusUtils.#traps.push(container);
		const keepInside = (event: KeyboardEvent) => {
			if (event.key !== 'Tab' || event.defaultPrevented || FocusUtils.#traps.at(-1) !== container) return;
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
			(returnTo as HTMLElement | null)?.focus?.();
		};
	}

	static #marked(container: Element): HTMLElement | undefined {
		return FocusUtils.tabbables(container).find((element) => element.matches(AUTOFOCUS_SELECTOR));
	}

	static #holdsFocus(container: Element): boolean {
		const active = container.ownerDocument.activeElement;
		return active !== null && active !== container && container.contains(active);
	}

	static #isRendered(element: HTMLElement): boolean {
		return element.checkVisibility?.({ visibilityProperty: true }) ?? true;
	}

	static #neighbor(content: HTMLElement, opener: HTMLElement, active: Element | null, backwards: boolean): HTMLElement | undefined {
		const reachable = FocusUtils.tabbables(content);
		if (active === opener) return backwards ? undefined : (reachable[0] ?? content);
		if (active === null || !content.contains(active)) return undefined;
		if (backwards) return active === content || active === reachable[0] ? opener : undefined;
		if (reachable.length > 0 && active !== reachable.at(-1)) return undefined;
		const dialog = opener.closest('[aria-modal="true"]');
		const around = FocusUtils.tabbables(dialog ?? opener.ownerDocument.body).filter((element) => !content.contains(element));
		return around[around.indexOf(opener) + 1] ?? (dialog === null ? undefined : around[0]);
	}
}

export { FocusUtils };
