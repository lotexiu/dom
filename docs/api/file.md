# `file`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TChooseFileOptions`](#tchoosefileoptions) | tipo | Options of `FileUtils.choose`. |
| [`FileUtils`](#fileutils) | classe | Saves content as a file and asks the person for a file, without leaving any element in the page. |

---

## `TChooseFileOptions`

tipo · [src/file/types.ts:4](../../src/file/types.ts#L4)

Options of `FileUtils.choose`.

```ts
type TChooseFileOptions = { … }
```

### Propriedades

#### `readonly accept?: string`

What the file dialog offers, as in the `accept` attribute: `'.json,application/json'`, `'audio/*'`.

---

## `FileUtils`

classe · [src/file/utils.ts:11](../../src/file/utils.ts#L11)

Saves content as a file and asks the person for a file, without leaving any element in the page.

```ts
class FileUtils
```

**Exemplo**

```ts
FileUtils.download('preset.json', JSON.stringify(preset), 'application/json')
const file = await FileUtils.choose({ accept: '.json' })
const text = await file?.text()
```

### Estáticos

#### `static download(name: string, content: BlobPart, type: string = FILE_DEFAULTS.DOWNLOAD_TYPE): void`

Starts a download of `content` as a file called `name`.

#### `static choose(options: TChooseFileOptions = {}): Promise<File | undefined>`

Opens the file dialog. Resolves with the chosen file, or `undefined` when the dialog is closed without one.
Browsers only open it from a user gesture, such as a click.
