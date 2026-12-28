# `focus`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`FocusUtils`](#focusutils) | classe | Keyboard focus helpers for overlays. |

---

## `FocusUtils`

classe · [src/focus/utils.ts:4](../../src/focus/utils.ts#L4)

Keyboard focus helpers for overlays.

```ts
class FocusUtils
```

### Estáticos

#### `static tabbables(container: Element): HTMLElement[]`

Elements inside `container` that Tab can reach, in document order (hidden, not rendered, inert and negative `tabindex` ones left out).

#### `static join(content: HTMLElement, opener: HTMLElement): () => void`

Puts `content` right after `opener` in the Tab order, wherever it is in the document (an overlay is usually moved to the
end of the body): Tab on the opener enters it, Tab on its last element goes on to what comes after the opener, and
Shift+Tab on its first element goes back to the opener. The focus only moves in by itself when an element of `content` is
marked with `autofocus` or `data-autofocus`. Returns the function that undoes it and gives the focus back to the opener
when it was inside. For non-modal overlays; a modal one uses `trap`.

#### `static trap(container: HTMLElement, returnTo: Element | null = container.ownerDocument.activeElement): () => void`

Keeps keyboard focus inside `container`: focuses the element marked with `autofocus` or `data-autofocus`, or else the
first tabbable one (or the container itself), makes Tab and Shift+Tab cycle inside it, brings Tab back when focus was lost
to the page, and returns the function that releases it and gives the focus back to `returnTo`. With several traps, only
the latest one acts. Pair it with a modal `Dialog`.

Focus that is already inside stays where it is. In that case pass `returnTo`, the element focused before `container`
showed up: by default it is the one focused now.
