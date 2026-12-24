import { FrameLoop } from '@lotexiu/typescript';
import type { TFrameCostReport, TPoint } from '@lotexiu/typescript';
import { CANVAS_DEFAULTS } from './declarations';
import type { TCanvasContext, TCanvasEmit, TCanvasPace, TCanvasProgram, TCanvasRuntime, TCanvasSettings, TCanvasSize, TCanvasSource } from './types';

/**
 * Runs a `TCanvasProgram` on a canvas with a `FrameLoop`: sizes the canvas, creates the runtime, clears and draws each frame and feeds it
 * the pointer, the accent color and the settings. It works on a `<canvas>` and on an `OffscreenCanvas` alike, so the same code runs on either thread.
 * @example
 * const loop = new CanvasLoop(canvas, program, { width: 800, height: 600 }, { report: console.log })
 * loop.pointer({ x: 10, y: 20 })
 * loop.stop()
 */
class CanvasLoop {
	readonly #canvas: TCanvasSource;
	readonly #program: TCanvasProgram;
	readonly #context: TCanvasContext;
	readonly #scale: number;
	readonly #loop: FrameLoop;
	readonly #emit: TCanvasEmit;
	#runtime: TCanvasRuntime | undefined;
	#pointer: TPoint | undefined;
	#previousPointer: TPoint | undefined;
	#color: string = CANVAS_DEFAULTS.FALLBACK_COLOR;
	#settings: TCanvasSettings;
	#animated: boolean;
	#size: TCanvasSize;
	#resolution: number;
	#drawingSize: TCanvasSize;

	/** Starts drawing `program` on `canvas`. Throws if the canvas has no 2D context. */
	constructor(canvas: TCanvasSource, program: TCanvasProgram, size: TCanvasSize, options: { readonly animated?: boolean; readonly settings?: TCanvasSettings; readonly pace?: TCanvasPace; readonly report?: (report: TFrameCostReport) => void; readonly emit?: TCanvasEmit } = {}) {
		const context = (canvas as HTMLCanvasElement).getContext('2d') as TCanvasContext | null;
		if (context === null) throw new Error('Canvas 2D context is not available');
		this.#canvas = canvas;
		this.#program = program;
		this.#context = context;
		this.#scale = program.scale ?? 1;
		this.#settings = options.settings ?? CANVAS_DEFAULTS.NO_SETTINGS;
		this.#animated = options.animated ?? true;
		this.#emit = options.emit ?? CANVAS_DEFAULTS.IGNORE_EVENT;
		this.#size = size;
		this.#drawingSize = size;
		this.#resolution = options.pace?.resolution ?? 1;
		this.#applySize();
		this.#loop = new FrameLoop({
			draw: ({ seconds, deltaSeconds }) => this.#draw(seconds, deltaSeconds),
			framesPerSecond: this.#capOf(options.pace),
			animated: options.animated,
			report: options.report,
		});
		this.#loop.start();
	}

	/** Resizes the canvas (CSS pixels) and restarts the program on the new size. */
	resize(size: TCanvasSize): void {
		this.#size = size;
		this.#applySize();
		this.#loop.redraw();
	}

	/** Tells the program where the pointer is, in CSS pixels of the canvas, or `undefined` when it left. */
	pointer(point: TPoint | undefined): void {
		if (point === undefined) {
			this.#pointer = undefined;
			this.#previousPointer = undefined;
			return;
		}
		this.#pointer = this.#scaled(point);
		this.#runtime?.pointerMove?.(this.#pointer, this.#previousPointer);
		this.#previousPointer = this.#pointer;
	}

	/** Tells the program the pointer was pressed at `point`, in CSS pixels of the canvas. */
	press(point: TPoint): void {
		this.#runtime?.pointerDown?.(this.#scaled(point));
	}

	/** Sets the accent color the program receives. */
	color(value: string): void {
		this.#color = value;
	}

	/** Replaces the settings the program receives and draws a frame with them. */
	settings(value: TCanvasSettings): void {
		this.#settings = value;
		this.#loop.redraw();
	}

	/** Changes the cap on frames per second and the resolution. The program restarts only when the resolution changes. */
	pace(value: TCanvasPace): void {
		this.#loop.setFramesPerSecond(this.#capOf(value));
		const resolution = value.resolution ?? 1;
		if (resolution === this.#resolution) return;
		this.#resolution = resolution;
		this.#applySize();
		this.#loop.redraw();
	}

	/** Turns continuous drawing on or off; turning it off draws one more frame, so the program can leave a finished picture. */
	setAnimated(value: boolean): void {
		this.#animated = value;
		this.#loop.setAnimated(value);
		if (!value) this.#loop.redraw();
	}

	/** Stops drawing. */
	stop(): void {
		this.#loop.stop();
	}

	#capOf(pace: TCanvasPace | undefined): number | undefined {
		const cap = Math.min(this.#program.framesPerSecond ?? Infinity, pace?.framesPerSecond ?? Infinity);
		return cap === Infinity ? undefined : cap;
	}

	#applySize(): void {
		const width = Math.max(1, Math.floor(this.#size.width * this.#scale));
		const height = Math.max(1, Math.floor(this.#size.height * this.#scale));
		this.#drawingSize = { width, height };
		this.#canvas.width = Math.max(1, Math.round(width * this.#resolution));
		this.#canvas.height = Math.max(1, Math.round(height * this.#resolution));
		if (this.#resolution !== 1) this.#context.setTransform(this.#canvas.width / width, 0, 0, this.#canvas.height / height, 0, 0);
		this.#runtime = this.#program.create(this.#drawingSize, this.#emit);
	}

	#scaled(point: TPoint): TPoint {
		return { x: point.x * this.#scale, y: point.y * this.#scale };
	}

	#draw(seconds: number, deltaSeconds: number): void {
		const { width, height } = this.#drawingSize;
		if (this.#program.keepsPreviousFrame !== true) this.#context.clearRect(0, 0, width, height);
		this.#runtime?.frame({ context: this.#context, width, height, seconds, deltaSeconds, pointer: this.#pointer, color: this.#color, settings: this.#settings, animated: this.#animated });
	}
}

export { CanvasLoop };
