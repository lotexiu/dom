# `storage`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`StorageUtils`](#storageutils) | classe | Connects the browser's storages to `storedSignal`. |

---

## `StorageUtils`

classe · [src/storage/utils.ts:4](../../src/storage/utils.ts#L4)

Connects the browser's storages to `storedSignal`.

```ts
class StorageUtils
```

### Estáticos

#### `static observed(storage: TStorage, options: { readonly followTabs?: boolean; readonly view?: Window } = {}): TStorage`

The same storage, able to tell `storedSignal` that another tab changed a key and that the page is about to go away, so the last change
is written even when the tab closes right after it. Pass `followTabs: false` to keep each tab with its own value.

**Exemplo**

```ts
const theme = storedSignal('app.theme', 'dark', { storage: StorageUtils.observed(localStorage) })
```
