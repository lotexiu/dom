import { afterEach, describe, expect, it } from 'vitest';
import { KeyboardState, MouseState } from '@lotexiu/typescript';
import { InputStateUtils } from '../../input-state/utils';

const pointer = (element: HTMLElement, type: string, buttons: number, init: PointerEventInit = {}) => element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, buttons, clientX: 10, clientY: 20, ...init }));

const key = (element: HTMLElement, type: 'keydown' | 'keyup', code: string, init: KeyboardEventInit = {}) => {
	const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, code, key: code, ...init });
	element.dispatchEvent(event);
	return event;
};

function setup() {
	const element = document.createElement('div');
	element.tabIndex = 0;
	document.body.append(element);
	const keyboard = new KeyboardState<string>();
	const mouse = new MouseState<number>();
	const unbind = InputStateUtils.bind(element, { keyboard, mouse });
	return { element, keyboard, mouse, unbind };
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('InputStateUtils.buttonsOf', () => {
	it('reads the bit mask in event.button numbering', () => {
		expect(InputStateUtils.buttonsOf(0)).toEqual([]);
		expect(InputStateUtils.buttonsOf(1)).toEqual([0]);
		expect(InputStateUtils.buttonsOf(3)).toEqual([0, 2]);
		expect(InputStateUtils.buttonsOf(4 | 16)).toEqual([1, 4]);
	});
});

describe('InputStateUtils.releasedModifiers', () => {
	it('lists the modifier codes the event reports as not held', () => {
		expect(InputStateUtils.releasedModifiers({ shiftKey: true, ctrlKey: true, altKey: true, metaKey: false })).toEqual(['MetaLeft', 'MetaRight']);
	});
});

describe('InputStateUtils.bind', () => {
	it('follows a second button pressed and released while the first is held', () => {
		const { element, mouse, unbind } = setup();
		pointer(element, 'pointerdown', 1, { button: 0 });
		expect(mouse.combo()).toEqual([0]);
		pointer(element, 'pointermove', 3, { button: 2 });
		expect(mouse.combo()).toEqual([0, 2]);
		pointer(element, 'pointermove', 2, { button: 0 });
		expect(mouse.combo()).toEqual([2]);
		pointer(element, 'pointerup', 0, { button: 2 });
		expect(mouse.combo()).toEqual([]);
		expect(mouse.position()).toEqual({ x: 10, y: 20 });
		unbind();
	});

	it('releases everything when the pointer is cancelled', () => {
		const { element, mouse, unbind } = setup();
		pointer(element, 'pointerdown', 1, { button: 0 });
		pointer(element, 'pointercancel', 1);
		expect(mouse.anyPressed()).toBe(false);
		unbind();
	});

	it('keeps the buttons still held when the pointer capture is lost', () => {
		const { element, mouse, unbind } = setup();
		pointer(element, 'pointerdown', 1, { button: 0 });
		pointer(element, 'pointermove', 3, { button: 2 });
		pointer(element, 'lostpointercapture', 3);
		expect(mouse.combo()).toEqual([0, 2]);
		pointer(element, 'pointerup', 0, { button: 2 });
		pointer(element, 'lostpointercapture', 0);
		expect(mouse.combo()).toEqual([]);
		unbind();
	});

	it('does not fail when the pointer cannot be captured', () => {
		const { element, mouse, unbind } = setup();
		element.setPointerCapture = () => {
			throw new DOMException('no such pointer', 'NotFoundError');
		};
		expect(() => pointer(element, 'pointerdown', 1, { button: 0 })).not.toThrow();
		expect(mouse.combo()).toEqual([0]);
		unbind();
	});

	it('releases keys and buttons when unbinding, so nothing stays held', () => {
		const { element, keyboard, mouse, unbind } = setup();
		key(element, 'keydown', 'KeyA');
		pointer(element, 'pointerdown', 1, { button: 0 });
		unbind();
		expect(keyboard.anyPressed()).toBe(false);
		expect(mouse.anyPressed()).toBe(false);
	});

	it('records key codes, lets Tab through and drops modifiers released elsewhere', () => {
		const { element, keyboard, unbind } = setup();
		key(element, 'keydown', 'ControlLeft', { ctrlKey: true });
		const captured = key(element, 'keydown', 'KeyK', { ctrlKey: true });
		expect(captured.defaultPrevented).toBe(true);
		expect(keyboard.combo()).toEqual(['ControlLeft', 'KeyK']);
		key(element, 'keyup', 'KeyK', { ctrlKey: false });
		expect(keyboard.combo()).toEqual([]);
		const tab = key(element, 'keydown', 'Tab');
		expect(tab.defaultPrevented).toBe(false);
		expect(keyboard.isPressed('Tab')).toBe(false);
		unbind();
	});

	it('releases keys and buttons on blur and stops after unbinding', () => {
		const { element, keyboard, mouse, unbind } = setup();
		key(element, 'keydown', 'KeyA');
		pointer(element, 'pointerdown', 1, { button: 0 });
		element.dispatchEvent(new FocusEvent('blur'));
		expect(keyboard.anyPressed()).toBe(false);
		expect(mouse.anyPressed()).toBe(false);
		unbind();
		key(element, 'keydown', 'KeyB');
		expect(keyboard.anyPressed()).toBe(false);
	});
});
