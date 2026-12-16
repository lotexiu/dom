# `scroll`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TVirtualizeOptions`](#tvirtualizeoptions) | tipo | Options of `ScrollUtils.virtualize`. |
| [`ScrollUtils`](#scrollutils) | classe | Scroll helpers. |

---

## `TVirtualizeOptions`

tipo · [src/scroll/types.ts:2](../../src/scroll/types.ts#L2)

Options of `ScrollUtils.virtualize`.

```ts
type TVirtualizeOptions = { … }
```

### Propriedades

#### `readonly orientation?: 'horizontal' | 'vertical'`

Axis the list scrolls along. Default `vertical`.

---

## `ScrollUtils`

classe · [src/scroll/utils.ts:5](../../src/scroll/utils.ts#L5)

Scroll helpers.

```ts
class ScrollUtils
```

### Estáticos

#### `static virtualize(container: HTMLElement, virtualizer: Virtualizer, options: TVirtualizeOptions = {}): () => void`

Keeps a `Virtualizer` in step with a scroll container, both ways: its scroll position (on every scroll, and back to the container
when `scrollToIndex` or `scroll` change it) and its visible length (now and when it resizes, where `ResizeObserver` exists).
Returns the function that stops following it.

**Exemplo**

```ts
const stop = ScrollUtils.virtualize(listElement, rows)
```
