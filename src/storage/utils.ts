import type { TStorage } from '@lotexiu/typescript';

/** Connects the browser's storages to `storedSignal`. */
class StorageUtils {
	/**
	 * The same storage, able to tell `storedSignal` that another tab changed a key and that the page is about to go away, so the last change
	 * is written even when the tab closes right after it. Pass `followTabs: false` to keep each tab with its own value.
	 * @example
	 * const theme = storedSignal('app.theme', 'dark', { storage: StorageUtils.observed(localStorage) })
	 */
	static observed(storage: TStorage, options: { readonly followTabs?: boolean; readonly view?: Window } = {}): TStorage {
		const { followTabs = true, view = window } = options;
		return {
			getItem: (key) => storage.getItem(key),
			setItem: (key, text) => storage.setItem(key, text),
			removeItem: (key) => storage.removeItem(key),
			onChange: (changedKey, listener) => {
				if (!followTabs) return () => {};
				const handle = (event: StorageEvent) => {
					if (event.storageArea !== null && event.storageArea !== (storage as unknown)) return;
					if (event.key === null || event.key === changedKey) listener();
				};
				view.addEventListener('storage', handle);
				return () => view.removeEventListener('storage', handle);
			},
			onLastChance: (listener) => {
				const handleVisibility = () => {
					if (view.document.visibilityState === 'hidden') listener();
				};
				view.addEventListener('pagehide', listener);
				view.document.addEventListener('visibilitychange', handleVisibility);
				return () => {
					view.removeEventListener('pagehide', listener);
					view.document.removeEventListener('visibilitychange', handleVisibility);
				};
			},
		};
	}
}

export { StorageUtils };
