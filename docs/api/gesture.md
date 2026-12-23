# `gesture`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TPointerGesture`](#tpointergesture) | tipo | What a pointer gesture does with the pointer's positions (viewport coordinates). |
| [`TGestureOptions`](#tgestureoptions) | tipo | Options of `GestureUtils.track`. |
| [`GestureUtils`](#gestureutils) | classe | Pointer gestures on elements: tracking a press-move-release, and the ones that drive a window frame and a pan-zoom view. |

---

## `TPointerGesture`

tipo · [src/gesture/types.ts:4](../../src/gesture/types.ts#L4)

What a pointer gesture does with the pointer's positions (viewport coordinates).

```ts
type TPointerGesture = { … }
```

### Métodos

#### `start(point: TPoint): boolean`

Called on the press; return `false` to refuse and let the event through.

#### `move(point: TPoint): void`

Called with the latest position, at most once per animation frame.

#### `end(cancelled: boolean): void`

Called on release, cancel or detach, after a final `move`. `cancelled` is `true` when the pointer was not released (cancelled, lost or detached).

---

## `TGestureOptions`

tipo · [src/gesture/types.ts:14](../../src/gesture/types.ts#L14)

Options of `GestureUtils.track`.

```ts
type TGestureOptions = { … }
```

### Propriedades

#### `readonly ignore?: string`

CSS selector of descendants that must not start a gesture. Default: form fields, buttons, links, editable content and `[data-no-drag]`.

---

## `GestureUtils`

classe · [src/gesture/utils.ts:8](../../src/gesture/utils.ts#L8)

Pointer gestures on elements: tracking a press-move-release, and the ones that drive a window frame and a pan-zoom view.

```ts
class GestureUtils
```

### Estáticos

#### `static track(handle: HTMLElement, gesture: TPointerGesture, options: TGestureOptions = {}): () => void`

Runs `gesture` for presses on `handle`: refuses other buttons and `options.ignore` descendants, captures the pointer so the gesture
survives leaving the handle, passes at most one move per animation frame and a final one on release, and turns touch scrolling off
on the handle while attached. The press does not select text, and a focusable handle (a button, or `tabindex` 0 or more) still
takes the focus, as a click would give it. Returns the function that detaches everything.

#### `static windowFrame(root: HTMLElement, frame: WindowFrame): () => void`

Wires a `WindowFrame` to the elements of a window: the `[data-window-titlebar]` moves it and each `[data-direction]` handle
resizes it (the attributes `frame.parts.titlebar()` and `frame.parts.handle(direction)` give). Snapping follows the frame's options, and a
cancelled pointer never snaps. Elements are found when called, so
render the window first. Returns the function that detaches everything.

**Exemplo**

```ts
const stop = GestureUtils.windowFrame(windowElement, notesFrame)
```

#### `static panZoom(viewport: HTMLElement, view: PanZoom): () => void`

Wires a `PanZoom` to a viewport element: dragging pans, the wheel zooms around the cursor (Ctrl or pinch gestures included), and the
viewport size is kept up to date. Points are relative to the element. Returns the function that detaches everything.

**Exemplo**

```ts
const stop = GestureUtils.panZoom(viewportElement, imageView)
```
