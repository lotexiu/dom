import { afterEach, describe, expect, it, vi } from 'vitest';
import { CanvasUtils } from '../../canvas/utils';
import type { TCanvasProgram, TCanvasWorkerRequest, TCanvasWorkerResponse, TCanvasWorkerScope } from '../../canvas/types';

afterEach(() => {
	document.body.innerHTML = '';
});

function fakeScope() {
	let listener: ((event: MessageEvent<TCanvasWorkerRequest>) => void) | undefined;
	const sent: TCanvasWorkerResponse[] = [];
	const scope: TCanvasWorkerScope = { addEventListener: (_type, handler) => (listener = handler), postMessage: (message) => sent.push(message) };
	return { scope, sent, receive: (request: TCanvasWorkerRequest) => listener?.({ data: request } as MessageEvent<TCanvasWorkerRequest>) };
}

describe('CanvasUtils.serve', () => {
	it('answers an unknown program with a failure', () => {
		const { scope, sent, receive } = fakeScope();
		CanvasUtils.serve(new Map(), scope);
		receive({ kind: 'start', canvas: {} as OffscreenCanvas, program: 'missing', size: { width: 1, height: 1 }, animated: true });
		expect(sent).toEqual([{ kind: 'failure', message: 'Unknown canvas program: missing' }]);
	});

	it('draws a known program on the canvas it received and stops on request', () => {
		const { scope, sent, receive } = fakeScope();
		const create = vi.fn(() => ({ frame: vi.fn() }));
		const program: TCanvasProgram = { create };
		CanvasUtils.serve(new Map([['stars', program]]), scope);
		const canvas = { width: 0, height: 0, getContext: () => ({ clearRect: vi.fn() }) } as unknown as OffscreenCanvas;
		receive({ kind: 'start', canvas, program: 'stars', size: { width: 30, height: 20 }, animated: false });
		expect(create).toHaveBeenCalledWith({ width: 30, height: 20 }, expect.any(Function));
		expect(sent).toEqual([]);
		receive({ kind: 'stop' });
	});

	it('forwards what the program emits to the page', () => {
		const { scope, sent, receive } = fakeScope();
		const program: TCanvasProgram = { create: (_size, emit) => ({ frame: vi.fn(), pointerDown: (point) => emit?.('hit', { x: point.x }) }) };
		CanvasUtils.serve(new Map([['stars', program]]), scope);
		const canvas = { width: 0, height: 0, getContext: () => ({ clearRect: vi.fn() }) } as unknown as OffscreenCanvas;
		receive({ kind: 'start', canvas, program: 'stars', size: { width: 30, height: 20 }, animated: false, settings: {} });
		receive({ kind: 'press', point: { x: 7, y: 2 } });
		expect(sent).toEqual([{ kind: 'event', name: 'hit', detail: { x: 7 } }]);
		receive({ kind: 'stop' });
	});
});

describe('CanvasUtils.mount', () => {
	it('falls back to the main thread when there is no worker support', () => {
		document.body.innerHTML = '<div id="host"></div>';
		const host = document.getElementById('host')!;
		vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ clearRect: vi.fn() } as unknown as CanvasRenderingContext2D);
		const onThread = vi.fn();
		const create = vi.fn(() => ({ frame: vi.fn() }));
		const mount = CanvasUtils.mount({ container: host, program: 'stars', createWorker: () => { throw new Error('no worker'); }, fallback: { create }, onThread });
		expect(onThread).toHaveBeenCalledWith('main');
		expect(host.querySelector('canvas')).not.toBeNull();
		mount.dispose();
		expect(host.querySelector('canvas')).toBeNull();
		vi.unstubAllGlobals();
	});

	it('gives the program only the pointer events the page accepts, and keeps the answer of the press until the release', () => {
		document.body.innerHTML = '<div id="host"></div><div id="window"></div>';
		const host = document.getElementById('host')!;
		const covering = document.getElementById('window')!;
		vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ clearRect: vi.fn() } as unknown as CanvasRenderingContext2D);
		const pointerMove = vi.fn();
		const pointerDown = vi.fn();
		const onEvent = vi.fn();
		const program: TCanvasProgram = { create: (_size, emit) => ({ frame: vi.fn(), pointerMove, pointerDown: (point) => { pointerDown(point); emit?.('hit'); } }) };
		const mount = CanvasUtils.mount({ container: host, program: 'stars', fallback: program, interactive: true, acceptsPointer: (event) => event.target === host, onEvent });
		const fire = (target: Element, type: string, buttons: number) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 4, clientY: 5, buttons }));

		fire(host, 'pointermove', 0);
		expect(pointerMove).toHaveBeenCalledTimes(1);
		fire(covering, 'pointermove', 0);
		expect(pointerMove).toHaveBeenCalledTimes(1);

		fire(covering, 'pointerdown', 1);
		fire(host, 'pointermove', 1);
		expect(pointerDown).not.toHaveBeenCalled();
		expect(pointerMove).toHaveBeenCalledTimes(1);
		fire(host, 'pointerup', 0);
		fire(host, 'pointermove', 0);
		expect(pointerMove).toHaveBeenLastCalledWith({ x: 4, y: 5 }, undefined);

		fire(host, 'pointerdown', 1);
		fire(covering, 'pointermove', 1);
		expect(pointerDown).toHaveBeenCalledTimes(1);
		expect(onEvent).toHaveBeenCalledWith('hit');
		expect(pointerMove).toHaveBeenCalledTimes(3);
		mount.dispose();
		vi.unstubAllGlobals();
	});
});
