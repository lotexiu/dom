import type { TFrameCostReport, TPoint } from '@lotexiu/typescript';

/** The 2D context a program draws on: the one of a `<canvas>` on the main thread or of an `OffscreenCanvas` inside a worker. */
type TCanvasContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** A drawing surface: a `<canvas>` or an `OffscreenCanvas`. */
type TCanvasSource = HTMLCanvasElement | OffscreenCanvas;

/** Width and height in CSS pixels. */
type TCanvasSize = {
	/** Width in CSS pixels. */
	readonly width: number;
	/** Height in CSS pixels. */
	readonly height: number;
};

/** Plain values the page passes to a program, such as the color mode; they must survive `postMessage`. */
type TCanvasSettings = Readonly<Record<string, string | number | boolean>>;

/** How much a canvas may spend drawing, chosen by the page. */
type TCanvasPace = {
	/** Cap on frames per second. A program with its own cap never goes above it. `0` pauses and keeps the last picture. Default: the program's cap, or every frame. */
	readonly framesPerSecond?: number;
	/** Multiplies the pixels of the canvas without changing the size of what is drawn; `0.5` draws a quarter of the pixels. Default `1`. */
	readonly resolution?: number;
};

/** What a program receives each frame. Sizes are in drawing pixels: CSS pixels times the program's `scale`, whatever the resolution chosen in `TCanvasPace`. */
type TCanvasFrame = {
	/** Where to draw. */
	readonly context: TCanvasContext;
	/** Width of the drawing. */
	readonly width: number;
	/** Height of the drawing. */
	readonly height: number;
	/** Seconds since the program started. */
	readonly seconds: number;
	/** Seconds since the previous frame. */
	readonly deltaSeconds: number;
	/** Where the pointer is, in canvas pixels, or `undefined` when it left the page or is over something `acceptsPointer` refused. */
	readonly pointer: TPoint | undefined;
	/** The accent color read from the page (`--accent` by default). */
	readonly color: string;
	/** The latest settings given to `mount` or `setSettings`; empty when none were given. */
	readonly settings: TCanvasSettings;
	/** Whether the canvas draws continuously; when `false` this frame is the one that stays on screen, so draw a finished picture. */
	readonly animated: boolean;
};

/** The state of one program on one canvas: draws frames and may react to the pointer. */
type TCanvasRuntime = {
	/** Draws one frame. */
	readonly frame: (frame: TCanvasFrame) => void;
	/** The pointer moved to `point`; `previous` is where it was. */
	readonly pointerMove?: (point: TPoint, previous: TPoint | undefined) => void;
	/** The pointer was pressed at `point`. */
	readonly pointerDown?: (point: TPoint) => void;
};

/** Tells the page that something happened in the drawing, such as a collision, so it can react outside the canvas (play a sound, count points). `detail` must survive `postMessage`. */
type TCanvasEmit = (name: string, detail?: TCanvasSettings) => void;

/** A drawing program: a factory of runtimes, plus how it wants to be run. Make it pure so it works on both threads. */
type TCanvasProgram = {
	/** Creates the runtime for a canvas of `size` (called again whenever the canvas is resized). `emit` reaches the page's `onEvent`; it is always given by `mount` and `CanvasLoop`, and may be left out by who calls `create` by hand. */
	readonly create: (size: TCanvasSize, emit?: TCanvasEmit) => TCanvasRuntime;
	/** Canvas pixels per CSS pixel; below `1` draws smaller and lets the browser scale up, which is cheap for soft backgrounds. Default `1`. */
	readonly scale?: number;
	/** Cap on frames per second. Default: every frame. */
	readonly framesPerSecond?: number;
	/** Skip clearing between frames, for trails. Default `false`. */
	readonly keepsPreviousFrame?: boolean;
};

/** Where a canvas is being drawn. */
type TCanvasThread = 'worker' | 'main';

/** Messages the page sends to the worker. */
type TCanvasWorkerRequest =
	| { readonly kind: 'start'; readonly canvas: OffscreenCanvas; readonly program: string; readonly size: TCanvasSize; readonly animated: boolean; readonly settings: TCanvasSettings; readonly pace?: TCanvasPace }
	| { readonly kind: 'resize'; readonly size: TCanvasSize }
	| { readonly kind: 'pointer'; readonly point: TPoint | undefined }
	| { readonly kind: 'press'; readonly point: TPoint }
	| { readonly kind: 'color'; readonly value: string }
	| { readonly kind: 'animated'; readonly value: boolean }
	| { readonly kind: 'settings'; readonly value: TCanvasSettings }
	| { readonly kind: 'pace'; readonly value: TCanvasPace }
	| { readonly kind: 'stop' };

/** Messages the worker sends back. */
type TCanvasWorkerResponse = ({ readonly kind: 'cost' } & TFrameCostReport) | { readonly kind: 'event'; readonly name: string; readonly detail?: TCanvasSettings } | { readonly kind: 'failure'; readonly message: string };

/** What the host reports about a canvas every half second. */
type TCanvasReport = TFrameCostReport & {
	/** Messages the page has sent to the worker so far (always `0` on the main thread). */
	readonly messagesSent: number;
};

/** The part of a worker's global scope that `CanvasUtils.serve` uses. */
type TCanvasWorkerScope = {
	/** Listens to the page's messages. */
	addEventListener(type: 'message', listener: (event: MessageEvent<TCanvasWorkerRequest>) => void): void;
	/** Sends a message to the page. */
	postMessage(message: TCanvasWorkerResponse): void;
};

/** Options of `CanvasUtils.mount`. */
type TCanvasMountOptions = {
	/** Element that receives the canvas and defines its size. */
	readonly container: HTMLElement;
	/** Name of the program, as registered with `CanvasUtils.serve` in the worker. */
	readonly program: string;
	/** Creates the worker (the bundler needs to see `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`). Without it, or without `OffscreenCanvas`, drawing stays on the main thread. */
	readonly createWorker?: () => Worker;
	/** The same program for the main thread; used when there is no worker or it fails. Without it a failed worker leaves the canvas empty. */
	readonly fallback?: TCanvasProgram;
	/** Forward the pointer and the accent color to the program. Default `false`. */
	readonly interactive?: boolean;
	/**
	 * Which pointer events reach the program when `interactive`. Return `false` for the ones over something else, such as a window in front
	 * of a background: the program then sees the pointer leave. The answer given when a button goes down holds until it is released, so
	 * dragging something over the canvas never reaches it. Default: every event of the page.
	 */
	readonly acceptsPointer?: (event: PointerEvent) => boolean;
	/** Draw continuously. Default `true`. */
	readonly animated?: boolean;
	/** Values the program reads in `frame.settings`, such as the color mode. Change them later with `setSettings`. */
	readonly settings?: TCanvasSettings;
	/** Cap on frames per second and resolution of the drawing. Change them later with `setPace`. */
	readonly pace?: TCanvasPace;
	/** CSS custom property that holds the accent color. Default `--accent`. */
	readonly colorVariable?: string;
	/** Called every half second with the cost of drawing. */
	readonly onReport?: (report: TCanvasReport) => void;
	/** Called when the program calls `emit`, on either thread. */
	readonly onEvent?: TCanvasEmit;
	/** Called when the canvas starts being drawn, with where. */
	readonly onThread?: (thread: TCanvasThread) => void;
};

/** A mounted canvas. */
type TCanvasMount = {
	/** Turns continuous drawing on or off. */
	readonly setAnimated: (value: boolean) => void;
	/** Replaces the settings the program receives and draws a frame with them, even when not animated. */
	readonly setSettings: (settings: TCanvasSettings) => void;
	/** Changes the cap on frames per second and the resolution; a new resolution restarts the program. */
	readonly setPace: (pace: TCanvasPace) => void;
	/** Stops drawing, ends the worker and removes the canvas and listeners. */
	readonly dispose: () => void;
};

export type {
	TCanvasContext,
	TCanvasSource,
	TCanvasSize,
	TCanvasSettings,
	TCanvasPace,
	TCanvasFrame,
	TCanvasRuntime,
	TCanvasEmit,
	TCanvasProgram,
	TCanvasThread,
	TCanvasWorkerRequest,
	TCanvasWorkerResponse,
	TCanvasReport,
	TCanvasWorkerScope,
	TCanvasMountOptions,
	TCanvasMount,
};
