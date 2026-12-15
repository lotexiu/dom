# `pointer`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TPointerPosition`](#tpointerposition) | tipo | The part of a pointer event `PointerUtils.offset` reads; a DOM `PointerEvent` fits as is. |
| [`TPointerDragOptions`](#tpointerdragoptions) | tipo | Options of `PointerUtils.drag`. |
| [`PointerUtils`](#pointerutils) | classe | Pointer helpers: clicks outside overlays, positions along a slider track and dragging elements. |

---

## `TPointerPosition`

tipo · [src/pointer/types.ts:2](../../src/pointer/types.ts#L2)

The part of a pointer event `PointerUtils.offset` reads; a DOM `PointerEvent` fits as is.

```ts
type TPointerPosition = { … }
```

### Propriedades

#### `readonly clientX: number`

Horizontal position in the viewport.

#### `readonly clientY: number`

Vertical position in the viewport.

---

## `TPointerDragOptions`

tipo · [src/pointer/types.ts:10](../../src/pointer/types.ts#L10)

Options of `PointerUtils.drag`.

```ts
type TPointerDragOptions = { … }
```

### Propriedades

#### `readonly target?: Element`

Element that moves; measured when a drag starts so the `Drag` keeps all of it inside its bounds. Default: the handle itself.

#### `readonly ignore?: string`

CSS selector of descendants that must not start a drag. Default: form fields, buttons, links, editable content and `[data-no-drag]`.

---

## `PointerUtils`

classe · [src/pointer/utils.ts:6](../../src/pointer/utils.ts#L6)

Pointer helpers: clicks outside overlays, positions along a slider track and dragging elements.

```ts
class PointerUtils
```

### Estáticos

#### `static onOutside(inside: () => readonly (Element | null | undefined)[], handler: () => void, target: Document = document): () => void`

Calls `handler` on a pointer down outside every element `inside` returns — wire it to a control's `interactOutside`
(`Dialog`, `Popover`, `Menu`, `Select`, `Combobox`). Returns the function that stops listening.

#### `static offset(position: TPointerPosition, track: Element, orientation: TOrientation = 'horizontal'): [offset: number, length: number]`

Distance of the pointer from the start of `track` along its axis, and the track length — the two numbers
`Slider.pointerDown`/`pointerMove` take.

**Exemplo**

```ts
volume.pointerDown(...PointerUtils.offset(event, trackElement))
```

#### `static drag(handle: HTMLElement, drag: Drag, options: TPointerDragOptions = {}): () => void`

Lets the pointer move a `Drag` by grabbing `handle`: measures `options.target` for the drag's size, captures the pointer so the
drag survives leaving the handle, applies at most one move per animation frame and a final one on release. Touch scrolling is
turned off on the handle while attached. The drag's value and bounds must use the same coordinates as the pointer (the viewport).
Returns the function that detaches everything.

**Exemplo**

```ts
const stop = PointerUtils.drag(titleBar, windowFrame, { target: windowElement })
```
