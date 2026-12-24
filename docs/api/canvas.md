# `canvas`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`CanvasLoop`](#canvasloop) | classe | Runs a `TCanvasProgram` on a canvas with a `FrameLoop`: sizes the canvas, creates the runtime, clears and draws each frame and feeds it the pointer, the accent color and the settings. It works on a `<canvas>` and on an `OffscreenCanvas` alike, so the same code runs on either thread. |
| [`TCanvasContext`](#tcanvascontext) | tipo | The 2D context a program draws on: the one of a `<canvas>` on the main thread or of an `OffscreenCanvas` inside a worker. |
| [`TCanvasSource`](#tcanvassource) | tipo | A drawing surface: a `<canvas>` or an `OffscreenCanvas`. |
| [`TCanvasSize`](#tcanvassize) | tipo | Width and height in CSS pixels. |
| [`TCanvasSettings`](#tcanvassettings) | tipo | Plain values the page passes to a program, such as the color mode; they must survive `postMessage`. |
| [`TCanvasPace`](#tcanvaspace) | tipo | How much a canvas may spend drawing, chosen by the page. |
| [`TCanvasFrame`](#tcanvasframe) | tipo | What a program receives each frame. Sizes are in drawing pixels: CSS pixels times the program's `scale`, whatever the resolution chosen in `TCanvasPace`. |
| [`TCanvasRuntime`](#tcanvasruntime) | tipo | The state of one program on one canvas: draws frames and may react to the pointer. |
| [`TCanvasEmit`](#tcanvasemit) | tipo | Tells the page that something happened in the drawing, such as a collision, so it can react outside the canvas (play a sound, count points). `detail` must survive `postMessage`. |
| [`TCanvasProgram`](#tcanvasprogram) | tipo | A drawing program: a factory of runtimes, plus how it wants to be run. Make it pure so it works on both threads. |
| [`TCanvasThread`](#tcanvasthread) | tipo | Where a canvas is being drawn. |
| [`TCanvasWorkerRequest`](#tcanvasworkerrequest) | tipo | Messages the page sends to the worker. |
| [`TCanvasWorkerResponse`](#tcanvasworkerresponse) | tipo | Messages the worker sends back. |
| [`TCanvasReport`](#tcanvasreport) | tipo | What the host reports about a canvas every half second. |
| [`TCanvasWorkerScope`](#tcanvasworkerscope) | tipo | The part of a worker's global scope that `CanvasUtils.serve` uses. |
| [`TCanvasMountOptions`](#tcanvasmountoptions) | tipo | Options of `CanvasUtils.mount`. |
| [`TCanvasMount`](#tcanvasmount) | tipo | A mounted canvas. |
| [`CanvasUtils`](#canvasutils) | classe | Draws animated canvases off the main thread. `mount` puts a canvas in an element and, when the browser can, hands it to a Web Worker (`OffscreenCanvas`) so the drawing never competes with the interface; `serve` is the worker side. The page only sends small messages (pointer, click, color, size, settings) and the worker draws by itself. Without worker support the same program runs on the main thread. |

---

## `CanvasLoop`

classe · [src/canvas/model.ts:14](../../src/canvas/model.ts#L14)

Runs a `TCanvasProgram` on a canvas with a `FrameLoop`: sizes the canvas, creates the runtime, clears and draws each frame and feeds it
the pointer, the accent color and the settings. It works on a `<canvas>` and on an `OffscreenCanvas` alike, so the same code runs on either thread.

```ts
class CanvasLoop
```

**Exemplo**

```ts
const loop = new CanvasLoop(canvas, program, { width: 800, height: 600 }, { report: console.log })
loop.pointer({ x: 10, y: 20 })
loop.stop()
```

### Construtor

#### `constructor(canvas: TCanvasSource, program: TCanvasProgram, size: TCanvasSize, options: { readonly animated?: boolean; readonly settings?: TCanvasSettings; readonly pace?: TCanvasPace; readonly report?: (report: TFrameCostReport) => void; readonly emit?: TCanvasEmit } = {})`

Starts drawing `program` on `canvas`. Throws if the canvas has no 2D context.

### Métodos

#### `resize(size: TCanvasSize): void`

Resizes the canvas (CSS pixels) and restarts the program on the new size.

#### `pointer(point: TPoint | undefined): void`

Tells the program where the pointer is, in CSS pixels of the canvas, or `undefined` when it left.

#### `press(point: TPoint): void`

Tells the program the pointer was pressed at `point`, in CSS pixels of the canvas.

#### `color(value: string): void`

Sets the accent color the program receives.

#### `settings(value: TCanvasSettings): void`

Replaces the settings the program receives and draws a frame with them.

#### `pace(value: TCanvasPace): void`

Changes the cap on frames per second and the resolution. The program restarts only when the resolution changes.

#### `setAnimated(value: boolean): void`

Turns continuous drawing on or off; turning it off draws one more frame, so the program can leave a finished picture.

#### `stop(): void`

Stops drawing.

---

## `TCanvasContext`

tipo · [src/canvas/types.ts:4](../../src/canvas/types.ts#L4)

The 2D context a program draws on: the one of a `<canvas>` on the main thread or of an `OffscreenCanvas` inside a worker.

```ts
type TCanvasContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
```

---

## `TCanvasSource`

tipo · [src/canvas/types.ts:7](../../src/canvas/types.ts#L7)

A drawing surface: a `<canvas>` or an `OffscreenCanvas`.

```ts
type TCanvasSource = HTMLCanvasElement | OffscreenCanvas
```

---

## `TCanvasSize`

tipo · [src/canvas/types.ts:10](../../src/canvas/types.ts#L10)

Width and height in CSS pixels.

```ts
type TCanvasSize = { … }
```

### Propriedades

#### `readonly width: number`

Width in CSS pixels.

#### `readonly height: number`

Height in CSS pixels.

---

## `TCanvasSettings`

tipo · [src/canvas/types.ts:18](../../src/canvas/types.ts#L18)

Plain values the page passes to a program, such as the color mode; they must survive `postMessage`.

```ts
type TCanvasSettings = Readonly<Record<string, string | number | boolean>>
```

---

## `TCanvasPace`

tipo · [src/canvas/types.ts:21](../../src/canvas/types.ts#L21)

How much a canvas may spend drawing, chosen by the page.

```ts
type TCanvasPace = { … }
```

### Propriedades

#### `readonly framesPerSecond?: number`

Cap on frames per second. A program with its own cap never goes above it. `0` pauses and keeps the last picture. Default: the program's cap, or every frame.

#### `readonly resolution?: number`

Multiplies the pixels of the canvas without changing the size of what is drawn; `0.5` draws a quarter of the pixels. Default `1`.

---

## `TCanvasFrame`

tipo · [src/canvas/types.ts:29](../../src/canvas/types.ts#L29)

What a program receives each frame. Sizes are in drawing pixels: CSS pixels times the program's `scale`, whatever the resolution chosen in `TCanvasPace`.

```ts
type TCanvasFrame = { … }
```

### Propriedades

#### `readonly context: TCanvasContext`

Where to draw.

#### `readonly width: number`

Width of the drawing.

#### `readonly height: number`

Height of the drawing.

#### `readonly seconds: number`

Seconds since the program started.

#### `readonly deltaSeconds: number`

Seconds since the previous frame.

#### `readonly pointer: TPoint | undefined`

Where the pointer is, in canvas pixels, or `undefined` when it left the page or is over something `acceptsPointer` refused.

#### `readonly color: string`

The accent color read from the page (`--accent` by default).

#### `readonly settings: TCanvasSettings`

The latest settings given to `mount` or `setSettings`; empty when none were given.

#### `readonly animated: boolean`

Whether the canvas draws continuously; when `false` this frame is the one that stays on screen, so draw a finished picture.

---

## `TCanvasRuntime`

tipo · [src/canvas/types.ts:51](../../src/canvas/types.ts#L51)

The state of one program on one canvas: draws frames and may react to the pointer.

```ts
type TCanvasRuntime = { … }
```

### Propriedades

#### `readonly frame: (frame: TCanvasFrame) => void`

Draws one frame.

#### `readonly pointerMove?: (point: TPoint, previous: TPoint | undefined) => void`

The pointer moved to `point`; `previous` is where it was.

#### `readonly pointerDown?: (point: TPoint) => void`

The pointer was pressed at `point`.

---

## `TCanvasEmit`

tipo · [src/canvas/types.ts:61](../../src/canvas/types.ts#L61)

Tells the page that something happened in the drawing, such as a collision, so it can react outside the canvas (play a sound, count points). `detail` must survive `postMessage`.

```ts
type TCanvasEmit = (name: string, detail?: TCanvasSettings) => void
```

---

## `TCanvasProgram`

tipo · [src/canvas/types.ts:64](../../src/canvas/types.ts#L64)

A drawing program: a factory of runtimes, plus how it wants to be run. Make it pure so it works on both threads.

```ts
type TCanvasProgram = { … }
```

### Propriedades

#### `readonly create: (size: TCanvasSize, emit?: TCanvasEmit) => TCanvasRuntime`

Creates the runtime for a canvas of `size` (called again whenever the canvas is resized). `emit` reaches the page's `onEvent`; it is always given by `mount` and `CanvasLoop`, and may be left out by who calls `create` by hand.

#### `readonly scale?: number`

Canvas pixels per CSS pixel; below `1` draws smaller and lets the browser scale up, which is cheap for soft backgrounds. Default `1`.

#### `readonly framesPerSecond?: number`

Cap on frames per second. Default: every frame.

#### `readonly keepsPreviousFrame?: boolean`

Skip clearing between frames, for trails. Default `false`.

---

## `TCanvasThread`

tipo · [src/canvas/types.ts:76](../../src/canvas/types.ts#L76)

Where a canvas is being drawn.

```ts
type TCanvasThread = 'worker' | 'main'
```

---

## `TCanvasWorkerRequest`

tipo · [src/canvas/types.ts:79](../../src/canvas/types.ts#L79)

Messages the page sends to the worker.

```ts
type TCanvasWorkerRequest =
| { readonly kind: 'start'; readonly canvas: OffscreenCanvas; readonly program: string; readonly size: TCanvasSize; readonly animated: boolean; readonly settings: TCanvasSettings; readonly pace?: TCanvasPace }
| { readonly kind: 'resize'; readonly size: TCanvasSize }
| { readonly kind: 'pointer'; readonly point: TPoint | undefined }
| { readonly kind: 'press'; readonly point: TPoint }
| { readonly kind: 'color'; readonly value: string }
| { readonly kind: 'animated'; readonly value: boolean }
| { readonly kind: 'settings'; readonly value: TCanvasSettings }
| { readonly kind: 'pace'; readonly value: TCanvasPace }
| { readonly kind: 'stop' }
```

---

## `TCanvasWorkerResponse`

tipo · [src/canvas/types.ts:91](../../src/canvas/types.ts#L91)

Messages the worker sends back.

```ts
type TCanvasWorkerResponse = ({ readonly kind: 'cost' } & TFrameCostReport) | { readonly kind: 'event'; readonly name: string; readonly detail?: TCanvasSettings } | { readonly kind: 'failure'; readonly message: string }
```

---

## `TCanvasReport`

tipo · [src/canvas/types.ts:94](../../src/canvas/types.ts#L94)

What the host reports about a canvas every half second.

```ts
type TCanvasReport = TFrameCostReport & {
	/** Messages the page has sent to the worker so far (always `0` on the main thread). */
	readonly messagesSent: number;
}
```

---

## `TCanvasWorkerScope`

tipo · [src/canvas/types.ts:100](../../src/canvas/types.ts#L100)

The part of a worker's global scope that `CanvasUtils.serve` uses.

```ts
type TCanvasWorkerScope = { … }
```

### Métodos

#### `addEventListener(type: 'message', listener: (event: MessageEvent<TCanvasWorkerRequest>) => void): void`

Listens to the page's messages.

#### `postMessage(message: TCanvasWorkerResponse): void`

Sends a message to the page.

---

## `TCanvasMountOptions`

tipo · [src/canvas/types.ts:108](../../src/canvas/types.ts#L108)

Options of `CanvasUtils.mount`.

```ts
type TCanvasMountOptions = { … }
```

### Propriedades

#### `readonly container: HTMLElement`

Element that receives the canvas and defines its size.

#### `readonly program: string`

Name of the program, as registered with `CanvasUtils.serve` in the worker.

#### `readonly createWorker?: () => Worker`

Creates the worker (the bundler needs to see `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`). Without it, or without `OffscreenCanvas`, drawing stays on the main thread.

#### `readonly fallback?: TCanvasProgram`

The same program for the main thread; used when there is no worker or it fails. Without it a failed worker leaves the canvas empty.

#### `readonly interactive?: boolean`

Forward the pointer and the accent color to the program. Default `false`.

#### `readonly acceptsPointer?: (event: PointerEvent) => boolean`

Which pointer events reach the program when `interactive`. Return `false` for the ones over something else, such as a window in front
of a background: the program then sees the pointer leave. The answer given when a button goes down holds until it is released, so
dragging something over the canvas never reaches it. Default: every event of the page.

#### `readonly animated?: boolean`

Draw continuously. Default `true`.

#### `readonly settings?: TCanvasSettings`

Values the program reads in `frame.settings`, such as the color mode. Change them later with `setSettings`.

#### `readonly pace?: TCanvasPace`

Cap on frames per second and resolution of the drawing. Change them later with `setPace`.

#### `readonly colorVariable?: string`

CSS custom property that holds the accent color. Default `--accent`.

#### `readonly onReport?: (report: TCanvasReport) => void`

Called every half second with the cost of drawing.

#### `readonly onEvent?: TCanvasEmit`

Called when the program calls `emit`, on either thread.

#### `readonly onThread?: (thread: TCanvasThread) => void`

Called when the canvas starts being drawn, with where.

---

## `TCanvasMount`

tipo · [src/canvas/types.ts:142](../../src/canvas/types.ts#L142)

A mounted canvas.

```ts
type TCanvasMount = { … }
```

### Propriedades

#### `readonly setAnimated: (value: boolean) => void`

Turns continuous drawing on or off.

#### `readonly setSettings: (settings: TCanvasSettings) => void`

Replaces the settings the program receives and draws a frame with them, even when not animated.

#### `readonly setPace: (pace: TCanvasPace) => void`

Changes the cap on frames per second and the resolution; a new resolution restarts the program.

#### `readonly dispose: () => void`

Stops drawing, ends the worker and removes the canvas and listeners.

---

## `CanvasUtils`

classe · [src/canvas/utils.ts:33](../../src/canvas/utils.ts#L33)

Draws animated canvases off the main thread. `mount` puts a canvas in an element and, when the browser can, hands it to a Web Worker
(`OffscreenCanvas`) so the drawing never competes with the interface; `serve` is the worker side. The page only sends small
messages (pointer, click, color, size, settings) and the worker draws by itself. Without worker support the same program runs on the main thread.

```ts
class CanvasUtils
```

**Exemplo**

```ts
// worker.ts
CanvasUtils.serve(new Map([['stars', starsProgram]]), self)
// page
const mount = CanvasUtils.mount({
  container: element,
  program: 'stars',
  createWorker: () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  fallback: starsProgram,
})
```

### Estáticos

#### `static supportsWorker(): boolean`

Whether this browser can draw a canvas inside a worker.

#### `static mount(options: TCanvasMountOptions): TCanvasMount`

Creates a canvas inside `options.container` and draws `options.program` on it in a worker, or on the main thread when there is no
worker support, no `createWorker`, or the worker fails (then `options.fallback` takes over). Follows the container's size.

#### `static serve(programs: ReadonlyMap<string, TCanvasProgram>, scope: TCanvasWorkerScope): void`

The worker side of `mount`: answers the page's messages by drawing the program named in `start` on the canvas it was given and
reporting its cost. Call it once, at the top of the worker, with the programs by name.
