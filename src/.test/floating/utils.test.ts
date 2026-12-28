import { afterEach, describe, expect, it } from 'vitest';
import { LayerStack, Popover } from '@lotexiu/typescript';
import { FloatingUtils } from '../../floating/utils';
import { PointerUtils } from '../../pointer/utils';

afterEach(() => {
	document.body.innerHTML = '';
});

function fakeRect(element: Element, rect: { left: number; top: number; width: number; height: number }) {
	element.getBoundingClientRect = () => ({ ...rect, x: rect.left, y: rect.top, right: rect.left + rect.width, bottom: rect.top + rect.height, toJSON: () => rect }) as DOMRect;
}

describe('PointerUtils.offset and FloatingUtils', () => {
	it('measures the pointer along the track axis', () => {
		const track = document.createElement('div');
		fakeRect(track, { left: 100, top: 50, width: 200, height: 20 });
		expect(PointerUtils.offset({ clientX: 150, clientY: 60 }, track)).toEqual([50, 200]);
		expect(PointerUtils.offset({ clientX: 150, clientY: 60 }, track, 'vertical')).toEqual([10, 20]);
	});

	it('places a popover from the measured anchor and content', () => {
		const anchor = document.createElement('button');
		const content = document.createElement('div');
		fakeRect(anchor, { left: 10, top: 10, width: 80, height: 30 });
		fakeRect(content, { left: 0, top: 0, width: 120, height: 60 });
		const popover = new Popover({ placement: 'bottom-start', offset: 4, layers: new LayerStack() });
		const stop = FloatingUtils.follow(popover, anchor, content);
		expect(popover.position()).toMatchObject({ x: 10, y: 44, side: 'bottom' });
		stop();
	});

	it('puts a non-modal popover after its anchor in the Tab order and leaves a modal one alone', () => {
		document.body.innerHTML = '<button id="anchor"></button><div id="content"><button id="inner"></button></div>';
		const [anchor, content] = [document.getElementById('anchor')!, document.getElementById('content')!];
		const tab = () => anchor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
		anchor.focus();
		const stop = FloatingUtils.follow(new Popover({ layers: new LayerStack() }), anchor, content);
		tab();
		expect(document.activeElement!.id).toBe('inner');
		stop();
		expect(document.activeElement).toBe(anchor);
		const stopModal = FloatingUtils.follow(new Popover({ modal: true, layers: new LayerStack() }), anchor, content);
		tab();
		expect(document.activeElement).toBe(anchor);
		stopModal();
	});

	it('places again when the anchor or the content changes size, and stops observing when released', () => {
		const observed: Element[] = [];
		let notifySizeChange = () => {};
		let disconnected = false;
		class FakeResizeObserver {
			constructor(callback: () => void) {
				notifySizeChange = callback;
			}
			observe(element: Element) {
				observed.push(element);
			}
			disconnect() {
				disconnected = true;
			}
		}
		const originalResizeObserver = globalThis.ResizeObserver;
		globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
		try {
			const anchor = document.createElement('button');
			const content = document.createElement('div');
			fakeRect(anchor, { left: 10, top: 10, width: 80, height: 30 });
			fakeRect(content, { left: 0, top: 0, width: 120, height: 60 });
			const popover = new Popover({ placement: 'bottom-start', layers: new LayerStack() });
			const stop = FloatingUtils.follow(popover, anchor, content);
			expect(observed).toEqual([anchor, content]);
			fakeRect(anchor, { left: 10, top: 100, width: 80, height: 30 });
			notifySizeChange();
			expect(popover.position()).toMatchObject({ y: 130 });
			stop();
			expect(disconnected).toBe(true);
		} finally {
			globalThis.ResizeObserver = originalResizeObserver;
		}
	});
});
