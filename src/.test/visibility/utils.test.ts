import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VisibilityUtils } from '../../visibility/utils';

let notify: (...visible: boolean[]) => void;
const disconnect = vi.fn();

class FakeIntersectionObserver {
	disconnect = disconnect;
	observe = vi.fn();
	constructor(callback: (entries: readonly { isIntersecting: boolean }[]) => void) {
		notify = (...visible) => callback(visible.map((isIntersecting) => ({ isIntersecting })));
	}
}

beforeEach(() => vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver));
afterEach(() => vi.unstubAllGlobals());

describe('VisibilityUtils.whileVisible', () => {
	it('starts and stops with the element, once each time', () => {
		const pause = vi.fn();
		const start = vi.fn(() => pause);
		const stop = VisibilityUtils.whileVisible(document.body, start);
		expect(start).not.toHaveBeenCalled();
		notify(true);
		notify(true);
		expect(start).toHaveBeenCalledTimes(1);
		notify(true, false);
		notify(false);
		expect(pause).toHaveBeenCalledTimes(1);
		notify(true);
		stop();
		expect(start).toHaveBeenCalledTimes(2);
		expect(pause).toHaveBeenCalledTimes(2);
		expect(disconnect).toHaveBeenCalledTimes(1);
	});

	it('stays on where the browser cannot tell', () => {
		vi.stubGlobal('IntersectionObserver', undefined);
		const pause = vi.fn();
		const stop = VisibilityUtils.whileVisible(document.body, () => pause);
		expect(pause).not.toHaveBeenCalled();
		stop();
		expect(pause).toHaveBeenCalledTimes(1);
	});
});

describe('VisibilityUtils.whenVisible', () => {
	it('runs only the first time', () => {
		const run = vi.fn();
		VisibilityUtils.whenVisible(document.body, run);
		notify(false);
		expect(run).not.toHaveBeenCalled();
		notify(true);
		expect(run).toHaveBeenCalledTimes(1);
		expect(disconnect).toHaveBeenCalledTimes(1);
	});

	it('runs right away where the browser cannot tell', () => {
		vi.stubGlobal('IntersectionObserver', undefined);
		const run = vi.fn();
		VisibilityUtils.whenVisible(document.body, run);
		expect(run).toHaveBeenCalledTimes(1);
	});
});
