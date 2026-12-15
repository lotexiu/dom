# `image`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TReadPixelsOptions`](#treadpixelsoptions) | tipo | Options of `ImageUtils.readPixels`. |
| [`ImageUtils`](#imageutils) | classe | Reads pixels from what the browser can draw (an image, a video frame, a canvas, a bitmap), so headless code that works on pixels, such as `ColorExtractionUtils` from `@lotexiu/typescript`, never needs to touch the DOM itself. |

---

## `TReadPixelsOptions`

tipo · [src/image/types.ts:2](../../src/image/types.ts#L2)

Options of `ImageUtils.readPixels`.

```ts
type TReadPixelsOptions = { … }
```

### Propriedades

#### `readonly maximumSide?: number`

Longest side, in pixels, of the copy that is read. Larger sources are scaled down. Default `64`.

---

## `ImageUtils`

classe · [src/image/utils.ts:13](../../src/image/utils.ts#L13)

Reads pixels from what the browser can draw (an image, a video frame, a canvas, a bitmap), so headless code that works on pixels,
such as `ColorExtractionUtils` from `@lotexiu/typescript`, never needs to touch the DOM itself.

```ts
class ImageUtils
```

**Exemplo**

```ts
const pixels = ImageUtils.readPixels(imageElement)
const colors = ColorExtractionUtils.extract(pixels.data)
```

### Estáticos

#### `static readPixels(source: CanvasImageSource, options: TReadPixelsOptions = {}): ImageData | undefined`

A small scaled copy of `source` as `ImageData`. `undefined` when the source has no size yet (an image still loading, a video
without a frame), when it is cross-origin without permission (the canvas would be tainted), or when there is no canvas.

#### `static sizeOf(source: CanvasImageSource): { readonly width: number; readonly height: number } | undefined`

Natural size of a drawable source, or `undefined` while it has none.
