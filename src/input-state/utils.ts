import type { MouseState } from '@lotexiu/typescript';
import { INPUT_STATE_DEFAULTS } from './declarations';
import type { TInputStateOptions } from './types';

type TModifierFlags = Pick<KeyboardEvent, 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>;

/**
 * Feeds `KeyboardState` and `MouseState` from an element, keeping them true to the hardware: a second mouse button pressed while another
 * is held arrives as a `pointermove`, not a `pointerdown`, so the pressed set is read from `event.buttons` on every pointer event; modifier
 * keys released outside the element are dropped by the next key event; and everything is released when the element or the window loses
 * focus or the page is hidden. Stopping (the returned function) releases them too, so nothing stays held.
 * A lost pointer capture follows `event.buttons` like any other pointer event; only `pointercancel` releases every button.
 * @example
 * const keyboard = new KeyboardState<string>()
 * const mouse = new MouseState<number>()
 * const unbind = InputStateUtils.bind(area, { keyboard, mouse })
 */
class InputStateUtils {
	/** The buttons held according to `buttons` (the `PointerEvent.buttons` bit mask), in `event.button` numbering: 0 left, 1 middle, 2 right, 3 back, 4 forward. */
	static buttonsOf(buttons: number): number[] {
		return INPUT_STATE_DEFAULTS.BUTTON_BITS.filter(([bit]) => (buttons & bit) !== 0).map(([, button]) => button);
	}

	/** The modifier key codes (`ShiftLeft`, `ControlRight`...) that `event` reports as not held. */
	static releasedModifiers(event: TModifierFlags): string[] {
		return INPUT_STATE_DEFAULTS.MODIFIER_CODES.filter(([flag]) => !event[flag]).flatMap(([, codes]) => [...codes]);
	}

	/** Makes `mouse` hold exactly `buttons`, pressing and releasing only what changed. */
	static syncButtons(mouse: MouseState<number>, buttons: readonly number[]): void {
		for (const held of mouse.combo()) if (!buttons.includes(held)) mouse.release(held);
		for (const button of buttons) mouse.press(button);
	}

	static #capture(element: HTMLElement, pointerId: number | undefined): void {
		if (element.setPointerCapture === undefined || pointerId === undefined) return;
		try {
			element.setPointerCapture(pointerId);
		} catch {
			return;
		}
	}

	/** Listens to `element` and feeds `options.keyboard` and `options.mouse`. The element should be focusable (`tabindex`). Returns the function that stops listening. */
	static bind(element: HTMLElement, options: TInputStateOptions): () => void {
		const { keyboard, mouse } = options;
		const view = element.ownerDocument.defaultView ?? window;
		const passKeys = options.passKeys ?? INPUT_STATE_DEFAULTS.PASS_KEYS;
		const preventDefault = options.preventDefault ?? true;
		const dropReleasedModifiers = (event: TModifierFlags) => {
			if (keyboard === undefined) return;
			for (const code of InputStateUtils.releasedModifiers(event)) keyboard.release(code);
		};
		const locate = (event: PointerEvent) => {
			if (mouse === undefined) return;
			const bounds = element.getBoundingClientRect();
			mouse.move(Math.round(event.clientX - bounds.left), Math.round(event.clientY - bounds.top));
		};
		const syncPointer = (event: PointerEvent) => {
			if (mouse === undefined) return;
			locate(event);
			InputStateUtils.syncButtons(mouse, InputStateUtils.buttonsOf(event.buttons));
		};
		const releaseAll = () => {
			keyboard?.reset();
			mouse?.reset();
		};
		const handleKeyDown = (event: KeyboardEvent) => {
			if (passKeys.includes(event.code) || passKeys.includes(event.key)) return;
			if (preventDefault) event.preventDefault();
			event.stopPropagation();
			dropReleasedModifiers(event);
			keyboard?.press(event.code);
		};
		const handleKeyUp = (event: KeyboardEvent) => {
			keyboard?.release(event.code);
			dropReleasedModifiers(event);
		};
		const handlePointerDown = (event: PointerEvent) => {
			InputStateUtils.#capture(element, event.pointerId);
			if (element.ownerDocument.activeElement !== element) element.focus();
			syncPointer(event);
		};
		const handlePointerEnd = (event: PointerEvent) => {
			if (mouse === undefined) return;
			locate(event);
			InputStateUtils.syncButtons(mouse, event.type === 'pointercancel' ? [] : InputStateUtils.buttonsOf(event.buttons));
		};
		const handleContextMenu = (event: Event) => {
			if (preventDefault) event.preventDefault();
		};
		const handleVisibility = () => {
			if (element.ownerDocument.visibilityState === 'hidden') releaseAll();
		};
		element.addEventListener('keydown', handleKeyDown);
		element.addEventListener('keyup', handleKeyUp);
		element.addEventListener('blur', releaseAll);
		element.addEventListener('pointerdown', handlePointerDown);
		element.addEventListener('pointermove', syncPointer);
		element.addEventListener('pointerup', handlePointerEnd);
		element.addEventListener('pointercancel', handlePointerEnd);
		element.addEventListener('lostpointercapture', handlePointerEnd);
		element.addEventListener('contextmenu', handleContextMenu);
		view.addEventListener('blur', releaseAll);
		element.ownerDocument.addEventListener('visibilitychange', handleVisibility);
		return () => {
			releaseAll();
			element.removeEventListener('keydown', handleKeyDown);
			element.removeEventListener('keyup', handleKeyUp);
			element.removeEventListener('blur', releaseAll);
			element.removeEventListener('pointerdown', handlePointerDown);
			element.removeEventListener('pointermove', syncPointer);
			element.removeEventListener('pointerup', handlePointerEnd);
			element.removeEventListener('pointercancel', handlePointerEnd);
			element.removeEventListener('lostpointercapture', handlePointerEnd);
			element.removeEventListener('contextmenu', handleContextMenu);
			view.removeEventListener('blur', releaseAll);
			element.ownerDocument.removeEventListener('visibilitychange', handleVisibility);
		};
	}
}

export { InputStateUtils };
