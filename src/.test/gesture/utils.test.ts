import { afterEach, describe, expect, it, vi } from 'vitest';
import { PanZoom, WindowFrame } from '@lotexiu/typescript';
import { GestureUtils } from '../../gesture/utils';

const dispatch = (element: Element, type: string, clientX: number, clientY: number, init: PointerEventInit = {}) => {
	element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX, clientY, pointerId: 1, button: 0, ...init }));
};

afterEach(() => {
	document.body.innerHTML = '';
	vi.useRealTimers();
});

describe('GestureUtils.track', () => {
	it('refuses a press when the gesture says no, and lets the event through', () => {
		document.body.innerHTML = '<div id="handle"></div>';
		const handle = document.getElementById('handle')!;
		const end = vi.fn();
		GestureUtils.track(handle, { start: () => false, move: vi.fn(), end });
		const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1 });
		handle.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(false);
		dispatch(handle, 'pointerup', 0, 0);
		expect(end).not.toHaveBeenCalled();
	});

	it('takes a handle that is itself interactive, and still ignores interactive elements inside it', () => {
		document.body.innerHTML = '<button id="handle"><span id="icon"></span><a id="link" href="#">x</a></button>';
		const handle = document.getElementById('handle')!;
		const start = vi.fn(() => true);
		GestureUtils.track(handle, { start, move: vi.fn(), end: vi.fn() });
		dispatch(document.getElementById('link')!, 'pointerdown', 1, 1);
		expect(start).not.toHaveBeenCalled();
		dispatch(document.getElementById('icon')!, 'pointerdown', 2, 3);
		expect(start).toHaveBeenCalledWith({ x: 2, y: 3 });
	});

	it('still focuses a focusable handle, which the prevented press would leave unfocused, and not a plain one', () => {
		document.body.innerHTML = '<button id="handle"></button><div id="plain"></div>';
		const handle = document.getElementById('handle')!;
		const plain = document.getElementById('plain')!;
		GestureUtils.track(handle, { start: () => true, move: vi.fn(), end: vi.fn() });
		GestureUtils.track(plain, { start: () => true, move: vi.fn(), end: vi.fn() });
		dispatch(handle, 'pointerdown', 1, 1);
		expect(document.activeElement).toBe(handle);
		dispatch(handle, 'pointerup', 1, 1);
		dispatch(plain, 'pointerdown', 1, 1, { pointerId: 2 });
		expect(document.activeElement).toBe(handle);
	});
});

describe('GestureUtils.windowFrame', () => {
	const mount = () => {
		document.body.innerHTML = '<section id="window"><header id="bar" data-window-titlebar><button id="close"></button></header><i id="corner" data-direction="se"></i></section>';
		return document.getElementById('window')!;
	};

	it('moves with the title bar and resizes with a handle', () => {
		vi.useFakeTimers();
		const root = mount();
		const frame = new WindowFrame({ value: { x: 100, y: 100, width: 300, height: 200 } });
		GestureUtils.windowFrame(root, frame);
		dispatch(document.getElementById('bar')!, 'pointerdown', 150, 110);
		dispatch(document.getElementById('bar')!, 'pointermove', 190, 150);
		vi.advanceTimersByTime(32);
		expect(frame.value()).toMatchObject({ x: 140, y: 140 });
		dispatch(document.getElementById('bar')!, 'pointerup', 190, 150);
		dispatch(document.getElementById('corner')!, 'pointerdown', 440, 340);
		dispatch(document.getElementById('corner')!, 'pointermove', 480, 360);
		vi.advanceTimersByTime(32);
		expect(frame.value()).toMatchObject({ x: 140, y: 140, width: 340, height: 220 });
		dispatch(document.getElementById('corner')!, 'pointerup', 480, 360);
		expect(frame.gesture()).toBeUndefined();
	});

	it('snaps when released at an edge and not when the pointer is cancelled', () => {
		const root = mount();
		const bar = document.getElementById('bar')!;
		const frame = new WindowFrame({ value: { x: 100, y: 100, width: 300, height: 200 }, bounds: { x: 0, y: 0, width: 1000, height: 600 }, snap: true });
		GestureUtils.windowFrame(root, frame);
		dispatch(bar, 'pointerdown', 150, 110);
		dispatch(bar, 'pointermove', 2, 300);
		dispatch(bar, 'pointercancel', 2, 300);
		expect(frame.placement()).toBeUndefined();
		dispatch(bar, 'pointerdown', 50, 310);
		dispatch(bar, 'pointermove', 2, 300);
		dispatch(bar, 'pointerup', 2, 300);
		expect(frame.placement()).toBe('left');
	});

	it('does not move from the buttons of the title bar, and does nothing once detached', () => {
		const root = mount();
		const frame = new WindowFrame();
		const stop = GestureUtils.windowFrame(root, frame);
		dispatch(document.getElementById('close')!, 'pointerdown', 0, 0);
		expect(frame.gesture()).toBeUndefined();
		stop();
		dispatch(document.getElementById('bar')!, 'pointerdown', 0, 0);
		expect(frame.gesture()).toBeUndefined();
	});
});

describe('GestureUtils.panZoom', () => {
	it('pans by dragging, zooms around the cursor with the wheel and measures the viewport', () => {
		vi.useFakeTimers();
		document.body.innerHTML = '<div id="view"></div>';
		const element = document.getElementById('view')!;
		element.getBoundingClientRect = () => ({ left: 10, top: 20, width: 400, height: 300 }) as DOMRect;
		const view = new PanZoom();
		GestureUtils.panZoom(element, view);
		expect(view.viewportSize()).toEqual({ width: 400, height: 300 });
		dispatch(element, 'pointerdown', 110, 120);
		dispatch(element, 'pointermove', 150, 150);
		vi.advanceTimersByTime(32);
		expect(view.value()).toMatchObject({ x: 40, y: 30 });
		dispatch(element, 'pointerup', 150, 150);
		const wheel = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 60, clientY: 70, deltaY: -1000 });
		element.dispatchEvent(wheel);
		expect(wheel.defaultPrevented).toBe(true);
		expect(view.value().scale).toBeGreaterThan(1);
	});
});
