# `visibility`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`VisibilityUtils`](#visibilityutils) | classe | Runs work only while an element can be seen. An element is out of sight when it, or something around it, is `display: none` (a minimized window, a closed tab) or is scrolled out; being covered by another element does not count. |

---

## `VisibilityUtils`

classe · [src/visibility/utils.ts:5](../../src/visibility/utils.ts#L5)

Runs work only while an element can be seen. An element is out of sight when it, or something around it, is `display: none` (a minimized
window, a closed tab) or is scrolled out; being covered by another element does not count.

```ts
class VisibilityUtils
```

### Estáticos

#### `static whileVisible(element: Element, start: () => () => void): () => void`

Calls `start` whenever `element` comes into sight and the function it returned whenever it goes out, so a drawing loop costs nothing
while nobody sees it. Keep simulations, audio and anything whose state matters outside of it. Where `IntersectionObserver` does not
exist it starts right away and stays on. Returns the function that stops everything.

**Exemplo**

```ts
const stop = VisibilityUtils.whileVisible(clockElement, () => {
	const timer = setInterval(drawClock, 1000)
	return () => clearInterval(timer)
})
```

#### `static whenVisible(element: Element, run: () => void): () => void`

Calls `run` once, the first time `element` is in sight: the moment to measure something that may be created hidden. Where
`IntersectionObserver` does not exist it runs right away. Returns the function that gives up waiting.

**Exemplo**

```ts
const stop = VisibilityUtils.whenVisible(mapElement, () => map.fit(mapSize, viewportSize))
```
