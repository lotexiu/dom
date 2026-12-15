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
		expect(create).toHaveBeenCalledWith({ width: 30, height: 20 });
		expect(sent).toEqual([]);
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
});
