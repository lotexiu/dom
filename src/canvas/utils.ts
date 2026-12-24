import type { TPoint } from '@lotexiu/typescript';
import { CANVAS_DEFAULTS } from './declarations';
import { CanvasLoop } from './model';
import type { TCanvasMount, TCanvasMountOptions, TCanvasPace, TCanvasProgram, TCanvasSettings, TCanvasSize, TCanvasThread, TCanvasWorkerRequest, TCanvasWorkerResponse, TCanvasWorkerScope } from './types';

type TBackend = {
	readonly thread: TCanvasThread;
	readonly resize: (size: TCanvasSize) => void;
	readonly pointer: (point: TPoint | undefined) => void;
	readonly press: (point: TPoint) => void;
	readonly color: (value: string) => void;
	readonly animated: (value: boolean) => void;
	readonly settings: (value: TCanvasSettings) => void;
	readonly pace: (value: TCanvasPace) => void;
	readonly stop: () => void;
};

/**
 * Draws animated canvases off the main thread. `mount` puts a canvas in an element and, when the browser can, hands it to a Web Worker
 * (`OffscreenCanvas`) so the drawing never competes with the interface; `serve` is the worker side. The page only sends small
 * messages (pointer, click, color, size, settings) and the worker draws by itself. Without worker support the same program runs on the main thread.
 * @example
 * // worker.ts
 * CanvasUtils.serve(new Map([['stars', starsProgram]]), self)
 * // page
 * const mount = CanvasUtils.mount({
 *   container: element,
 *   program: 'stars',
 *   createWorker: () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
 *   fallback: starsProgram,
 * })
 */
class CanvasUtils {
	/** Whether this browser can draw a canvas inside a worker. */
	static supportsWorker(): boolean {
		return typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype;
	}

	/**
	 * Creates a canvas inside `options.container` and draws `options.program` on it in a worker, or on the main thread when there is no
	 * worker support, no `createWorker`, or the worker fails (then `options.fallback` takes over). Follows the container's size.
	 */
	static mount(options: TCanvasMountOptions): TCanvasMount {
		const { container } = options;
		const view = container.ownerDocument.defaultView ?? window;
		let canvas: HTMLCanvasElement | undefined;
		let backend: TBackend | undefined;
		let disposed = false;
		let settings = options.settings ?? CANVAS_DEFAULTS.NO_SETTINGS;
		let pace = options.pace ?? CANVAS_DEFAULTS.FULL_PACE;

		const release = () => {
			backend?.stop();
			backend = undefined;
			canvas?.remove();
			canvas = undefined;
		};
		const startMain = () => {
			if (options.fallback === undefined) return;
			canvas = CanvasUtils.#createCanvas(container);
			backend = CanvasUtils.#mainBackend(options, canvas, options.fallback, settings, pace);
			options.onThread?.('main');
		};
		const start = () => {
			if (options.createWorker !== undefined && CanvasUtils.supportsWorker()) {
				try {
					canvas = CanvasUtils.#createCanvas(container);
					backend = CanvasUtils.#workerBackend(options, options.createWorker, canvas, settings, pace, () => {
						if (disposed) return;
						release();
						startMain();
					});
					options.onThread?.('worker');
					return;
				} catch {
					release();
				}
			}
			startMain();
		};
		start();

		const observer = new ResizeObserver(() => backend?.resize(CanvasUtils.#measure(container)));
		observer.observe(container);
		const stopPointer = options.interactive === true ? CanvasUtils.#forwardPointer(options, view, () => backend) : () => {};

		return {
			setAnimated: (value) => backend?.animated(value),
			setSettings: (value) => {
				settings = value;
				backend?.settings(value);
			},
			setPace: (value) => {
				pace = value;
				backend?.pace(value);
			},
			dispose: () => {
				disposed = true;
				observer.disconnect();
				stopPointer();
				release();
			},
		};
	}

	/**
	 * The worker side of `mount`: answers the page's messages by drawing the program named in `start` on the canvas it was given and
	 * reporting its cost. Call it once, at the top of the worker, with the programs by name.
	 */
	static serve(programs: ReadonlyMap<string, TCanvasProgram>, scope: TCanvasWorkerScope): void {
		let loop: CanvasLoop | undefined;
		scope.addEventListener('message', (event) => {
			const request = event.data;
			switch (request.kind) {
				case 'start': {
					const program = programs.get(request.program);
					if (program === undefined) {
						scope.postMessage({ kind: 'failure', message: `Unknown canvas program: ${request.program}` });
						return;
					}
					try {
						loop = new CanvasLoop(request.canvas, program, request.size, { animated: request.animated, settings: request.settings, pace: request.pace, report: (report) => scope.postMessage({ kind: 'cost', ...report }), emit: (name, detail) => scope.postMessage({ kind: 'event', name, detail }) });
					} catch (error) {
						scope.postMessage({ kind: 'failure', message: error instanceof Error ? error.message : String(error) });
					}
					return;
				}
				case 'resize':
					loop?.resize(request.size);
					return;
				case 'pointer':
					loop?.pointer(request.point);
					return;
				case 'press':
					loop?.press(request.point);
					return;
				case 'color':
					loop?.color(request.value);
					return;
				case 'animated':
					loop?.setAnimated(request.value);
					return;
				case 'settings':
					loop?.settings(request.value);
					return;
				case 'pace':
					loop?.pace(request.value);
					return;
				case 'stop':
					loop?.stop();
					loop = undefined;
					return;
			}
		});
	}

	static #createCanvas(container: HTMLElement): HTMLCanvasElement {
		const canvas = container.ownerDocument.createElement('canvas');
		canvas.className = CANVAS_DEFAULTS.CANVAS_CLASS;
		canvas.setAttribute('aria-hidden', 'true');
		canvas.style.cssText = 'display:block;width:100%;height:100%';
		container.append(canvas);
		return canvas;
	}

	static #measure(container: HTMLElement): TCanvasSize {
		return { width: Math.max(1, container.clientWidth), height: Math.max(1, container.clientHeight) };
	}

	static #workerBackend(options: TCanvasMountOptions, createWorker: () => Worker, canvas: HTMLCanvasElement, settings: TCanvasSettings, pace: TCanvasPace, onFailure: () => void): TBackend {
		const worker = createWorker();
		let messagesSent = 0;
		const send = (request: TCanvasWorkerRequest, transfer: Transferable[] = []) => {
			messagesSent += 1;
			worker.postMessage(request, transfer);
		};
		worker.onmessage = (event: MessageEvent<TCanvasWorkerResponse>) => {
			if (event.data.kind === 'cost') options.onReport?.({ milliseconds: event.data.milliseconds, framesPerSecond: event.data.framesPerSecond, messagesSent });
			else if (event.data.kind === 'event') options.onEvent?.(event.data.name, event.data.detail);
			else onFailure();
		};
		worker.onerror = onFailure;
		const offscreen = canvas.transferControlToOffscreen();
		send({ kind: 'start', canvas: offscreen, program: options.program, size: CanvasUtils.#measure(options.container), animated: options.animated ?? true, settings, pace }, [offscreen]);
		return {
			thread: 'worker',
			resize: (size) => send({ kind: 'resize', size }),
			pointer: (point) => send({ kind: 'pointer', point }),
			press: (point) => send({ kind: 'press', point }),
			color: (value) => send({ kind: 'color', value }),
			animated: (value) => send({ kind: 'animated', value }),
			settings: (value) => send({ kind: 'settings', value }),
			pace: (value) => send({ kind: 'pace', value }),
			stop: () => {
				send({ kind: 'stop' });
				worker.terminate();
			},
		};
	}

	static #mainBackend(options: TCanvasMountOptions, canvas: HTMLCanvasElement, program: TCanvasProgram, settings: TCanvasSettings, pace: TCanvasPace): TBackend {
		const loop = new CanvasLoop(canvas, program, CanvasUtils.#measure(options.container), {
			animated: options.animated,
			settings,
			pace,
			report: (report) => options.onReport?.({ ...report, messagesSent: 0 }),
			emit: options.onEvent,
		});
		return {
			thread: 'main',
			resize: (size) => loop.resize(size),
			pointer: (point) => loop.pointer(point),
			press: (point) => loop.press(point),
			color: (value) => loop.color(value),
			animated: (value) => loop.setAnimated(value),
			settings: (value) => loop.settings(value),
			pace: (value) => loop.pace(value),
			stop: () => loop.stop(),
		};
	}

	static #forwardPointer(options: TCanvasMountOptions, view: Window, backend: () => TBackend | undefined): () => void {
		const { container, colorVariable = CANVAS_DEFAULTS.COLOR_VARIABLE } = options;
		let inside = false;
		let acceptedPress: boolean | undefined;
		const locate = (event: PointerEvent): TPoint => {
			const bounds = container.getBoundingClientRect();
			return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
		};
		const accepts = (event: PointerEvent) => options.acceptsPointer?.(event) ?? true;
		const handleLeave = () => {
			if (inside) backend()?.pointer(undefined);
			inside = false;
		};
		const handleMove = (event: PointerEvent) => {
			if (event.buttons === 0) acceptedPress = undefined;
			if (!(acceptedPress ?? accepts(event))) return handleLeave();
			inside = true;
			backend()?.pointer(locate(event));
		};
		const handleDown = (event: PointerEvent) => {
			acceptedPress = accepts(event);
			if (acceptedPress) backend()?.press(locate(event));
			else handleLeave();
		};
		const handleRelease = () => {
			acceptedPress = undefined;
		};
		const root = container.ownerDocument.documentElement;
		let lastColor = '';
		const syncColor = () => {
			const color = view.getComputedStyle(root).getPropertyValue(colorVariable).trim() || CANVAS_DEFAULTS.FALLBACK_COLOR;
			if (color === lastColor) return;
			lastColor = color;
			backend()?.color(color);
		};
		view.addEventListener('pointermove', handleMove, { passive: true });
		view.addEventListener('pointerdown', handleDown, { passive: true });
		for (const name of ['pointerup', 'pointercancel']) view.addEventListener(name, handleRelease, { capture: true, passive: true });
		root.addEventListener('pointerleave', handleLeave);
		syncColor();
		const timer = view.setInterval(syncColor, CANVAS_DEFAULTS.COLOR_POLL_MILLISECONDS);
		return () => {
			view.clearInterval(timer);
			view.removeEventListener('pointermove', handleMove);
			view.removeEventListener('pointerdown', handleDown);
			for (const name of ['pointerup', 'pointercancel']) view.removeEventListener(name, handleRelease, { capture: true });
			root.removeEventListener('pointerleave', handleLeave);
		};
	}
}

export { CanvasUtils };
