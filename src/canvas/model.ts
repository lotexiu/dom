import { FrameLoop } from '@lotexiu/typescript';
import type { TFrameCostReport, TPoint } from '@lotexiu/typescript';
import { CANVAS_DEFAULTS } from './declarations';
import type { TCanvasContext, TCanvasProgram, TCanvasRuntime, TCanvasSettings, TCanvasSize, TCanvasSource } from './types';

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
	#runtime: TCanvasRuntime | undefined;
	#pointer: TPoint | undefined;
	#previousPointer: TPoint | undefined;
	#color: string = CANVAS_DEFAULTS.FALLBACK_COLOR;
	#settings: TCanvasSettings;
	#animated: boolean;

	/** Starts drawing `program` on `canvas`. Throws if the canvas has no 2D context. */
	constructor(canvas: TCanvasSource, program: TCanvasProgram, size: TCanvasSize, options: { readonly animated?: boolean; readonly settings?: TCanvasSettings; readonly report?: (report: TFrameCostReport) => void } = {}) {
		const context = (canvas as HTMLCanvasElement).getContext('2d') as TCanvasContext | null;
		if (context === null) throw new Error('Canvas 2D context is not available');
		this.#canvas = canvas;
		this.#program = program;
		this.#context = context;
		this.#scale = program.scale ?? 1;
		this.#settings = options.settings ?? CANVAS_DEFAULTS.NO_SETTINGS;
		this.#animated = options.animated ?? true;
		this.#applySize(size);
		this.#loop = new FrameLoop({
			draw: ({ seconds, deltaSeconds }) => this.#draw(seconds, deltaSeconds),
			framesPerSecond: program.framesPerSecond,
			animated: options.animated,
			report: options.report,
		});
		this.#loop.start();
	}

	/** Resizes the canvas (CSS pixels) and restarts the program on the new size. */
	resize(size: TCanvasSize): void {
		this.#applySize(size);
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

	#applySize(size: TCanvasSize): void {
		this.#canvas.width = Math.max(1, Math.floor(size.width * this.#scale));
		this.#canvas.height = Math.max(1, Math.floor(size.height * this.#scale));
		this.#runtime = this.#program.create({ width: this.#canvas.width, height: this.#canvas.height });
	}

	#scaled(point: TPoint): TPoint {
		return { x: point.x * this.#scale, y: point.y * this.#scale };
	}

	#draw(seconds: number, deltaSeconds: number): void {
		const { width, height } = this.#canvas;
		if (this.#program.keepsPreviousFrame !== true) this.#context.clearRect(0, 0, width, height);
		this.#runtime?.frame({ context: this.#context, width, height, seconds, deltaSeconds, pointer: this.#pointer, color: this.#color, settings: this.#settings, animated: this.#animated });
	}
}

export { CanvasLoop };
