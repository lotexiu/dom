# `input-state`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TInputStateOptions`](#tinputstateoptions) | tipo | Options of `InputStateUtils.bind`. |
| [`InputStateUtils`](#inputstateutils) | classe | Feeds `KeyboardState` and `MouseState` from an element, keeping them true to the hardware: a second mouse button pressed while another is held arrives as a `pointermove`, not a `pointerdown`, so the pressed set is read from `event.buttons` on every pointer event; modifier keys released outside the element are dropped by the next key event; and everything is released when the element or the window loses focus or the page is hidden. Stopping (the returned function) releases them too, so nothing stays held. A lost pointer capture follows `event.buttons` like any other pointer event; only `pointercancel` releases every button. |

---

## `TInputStateOptions`

tipo · [src/input-state/types.ts:4](../../src/input-state/types.ts#L4)

Options of `InputStateUtils.bind`.

```ts
type TInputStateOptions = { … }
```

### Propriedades

#### `readonly keyboard?: KeyboardState<string>`

Receives `event.code` of every key pressed while the element has focus.

#### `readonly mouse?: MouseState<number>`

Receives the pointer position (relative to the element, rounded) and the pressed buttons (`event.button` numbering).

#### `readonly passKeys?: readonly string[]`

Keys left to the browser, like `Tab` so focus can leave. Default `['Tab']`.

#### `readonly preventDefault?: boolean`

Cancel the browser's own reaction to captured keys and to the context menu. Default `true`.

---

## `InputStateUtils`

classe · [src/input-state/utils.ts:18](../../src/input-state/utils.ts#L18)

Feeds `KeyboardState` and `MouseState` from an element, keeping them true to the hardware: a second mouse button pressed while another
is held arrives as a `pointermove`, not a `pointerdown`, so the pressed set is read from `event.buttons` on every pointer event; modifier
keys released outside the element are dropped by the next key event; and everything is released when the element or the window loses
focus or the page is hidden. Stopping (the returned function) releases them too, so nothing stays held.
A lost pointer capture follows `event.buttons` like any other pointer event; only `pointercancel` releases every button.

```ts
class InputStateUtils
```

**Exemplo**

```ts
const keyboard = new KeyboardState<string>()
const mouse = new MouseState<number>()
const unbind = InputStateUtils.bind(area, { keyboard, mouse })
```

### Estáticos

#### `static buttonsOf(buttons: number): number[]`

The buttons held according to `buttons` (the `PointerEvent.buttons` bit mask), in `event.button` numbering: 0 left, 1 middle, 2 right, 3 back, 4 forward.

#### `static releasedModifiers(event: TModifierFlags): string[]`

The modifier key codes (`ShiftLeft`, `ControlRight`...) that `event` reports as not held.

#### `static syncButtons(mouse: MouseState<number>, buttons: readonly number[]): void`

Makes `mouse` hold exactly `buttons`, pressing and releasing only what changed.

#### `static bind(element: HTMLElement, options: TInputStateOptions): () => void`

Listens to `element` and feeds `options.keyboard` and `options.mouse`. The element should be focusable (`tabindex`). Returns the function that stops listening.
