import { afterEach, describe, expect, it, vi } from 'vitest';
import { Drag } from '@lotexiu/typescript';
import { PointerUtils } from '../../pointer/utils';

afterEach(() => {
	document.body.innerHTML = '';
});


describe('PointerUtils.onOutside', () => {
	it('ignores pointer downs inside the given elements', () => {
		document.body.innerHTML = '<div id="inside"><span id="child"></span></div><div id="outside"></div>';
		const handler = vi.fn();
		const stop = PointerUtils.onOutside(() => [document.getElementById('inside')], handler);
		document.getElementById('child')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		expect(handler).not.toHaveBeenCalled();
		document.getElementById('outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		expect(handler).toHaveBeenCalledOnce();
		stop();
	});
});


describe('PointerUtils.drag', () => {
	const viewport = { x: 0, y: 0, width: 1000, height: 600 };

	const dispatch = (element: Element, type: string, clientX: number, clientY: number, init: PointerEventInit = {}) => {
		element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX, clientY, pointerId: 1, button: 0, ...init }));
	};

	const mount = (html = '<div id="handle"><span id="label"></span><button id="action"></button></div>') => {
		document.body.innerHTML = html;
		const handle = document.getElementById('handle')!;
		handle.getBoundingClientRect = () => ({ width: 200, height: 100 }) as DOMRect;
		return handle;
	};

	afterEach(() => {
		vi.useRealTimers();
	});

	it('moves the drag with the pointer, one update per frame, and applies the last position on release', () => {
		vi.useFakeTimers();
		const handle = mount();
		const frame = new Drag({ bounds: viewport });
		const stop = PointerUtils.drag(handle, frame);
		dispatch(handle, 'pointerdown', 10, 10);
		expect(frame.dragging()).toBe(true);
		dispatch(handle, 'pointermove', 50, 50);
		dispatch(handle, 'pointermove', 90, 70);
		expect(frame.value()).toEqual({ x: 0, y: 0 });
		vi.advanceTimersByTime(32);
		expect(frame.value()).toEqual({ x: 80, y: 60 });
		dispatch(handle, 'pointermove', 110, 110);
		dispatch(handle, 'pointerup', 110, 110);
		expect(frame.value()).toEqual({ x: 100, y: 100 });
		expect(frame.dragging()).toBe(false);
		stop();
	});

	it('measures the target so the whole element stays inside the bounds', () => {
		vi.useFakeTimers();
		const handle = mount();
		const frame = new Drag({ bounds: viewport });
		PointerUtils.drag(handle, frame);
		dispatch(handle, 'pointerdown', 0, 0);
		dispatch(handle, 'pointermove', 5000, 5000);
		vi.advanceTimersByTime(32);
		expect(frame.size()).toEqual({ width: 200, height: 100 });
		expect(frame.value()).toEqual({ x: 800, y: 500 });
	});

	it('does not start from interactive descendants, other buttons or a second pointer', () => {
		const handle = mount();
		const frame = new Drag();
		PointerUtils.drag(handle, frame);
		dispatch(document.getElementById('action')!, 'pointerdown', 0, 0);
		expect(frame.dragging()).toBe(false);
		dispatch(handle, 'pointerdown', 0, 0, { button: 2 });
		expect(frame.dragging()).toBe(false);
		dispatch(document.getElementById('label')!, 'pointerdown', 0, 0);
		expect(frame.dragging()).toBe(true);
		dispatch(handle, 'pointermove', 40, 40, { pointerId: 2 });
		dispatch(handle, 'pointerup', 40, 40, { pointerId: 2 });
		expect(frame.dragging()).toBe(true);
	});

	it('does not start when the drag is disabled', () => {
		const handle = mount();
		const frame = new Drag({ disabled: true });
		PointerUtils.drag(handle, frame);
		const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1 });
		handle.dispatchEvent(event);
		expect(frame.dragging()).toBe(false);
		expect(event.defaultPrevented).toBe(false);
	});

	it('turns touch scrolling off while attached and detaches completely', () => {
		vi.useFakeTimers();
		const handle = mount();
		handle.style.touchAction = 'pan-y';
		const frame = new Drag();
		const stop = PointerUtils.drag(handle, frame);
		expect(handle.style.touchAction).toBe('none');
		dispatch(handle, 'pointerdown', 0, 0);
		stop();
		expect(frame.dragging()).toBe(false);
		expect(handle.style.touchAction).toBe('pan-y');
		dispatch(handle, 'pointerdown', 0, 0);
		expect(frame.dragging()).toBe(false);
	});
});
