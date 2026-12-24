import { storedSignal } from '@lotexiu/typescript';
import { beforeEach, describe, expect, it } from 'vitest';
import { StorageUtils } from '../../storage/utils';

const change = (key: string | null, text: string) => {
	if (key !== null) localStorage.setItem(key, text);
	window.dispatchEvent(new StorageEvent('storage', { key, storageArea: localStorage }));
};

describe('StorageUtils.observed', () => {
	beforeEach(() => localStorage.clear());

	it('follows another tab, unless told not to', () => {
		const shared = storedSignal('size', 1, { storage: StorageUtils.observed(localStorage) });
		const own = storedSignal('size', 1, { storage: StorageUtils.observed(localStorage, { followTabs: false }) });
		change('size', '5');
		expect([shared(), own()]).toEqual([5, 1]);
		change('other', '9');
		expect(shared()).toBe(5);
		shared.dispose();
		change('size', '8');
		expect(shared()).toBe(5);
	});

	it('goes back to the start when another tab clears everything', () => {
		const size = storedSignal('size', 1, { storage: StorageUtils.observed(localStorage) });
		change('size', '5');
		localStorage.clear();
		change(null, '');
		expect(size()).toBe(1);
	});

	it('writes the pending change when the page goes away', () => {
		const size = storedSignal('size', 1, { storage: StorageUtils.observed(localStorage) });
		size.set(3);
		expect(localStorage.getItem('size')).toBeNull();
		window.dispatchEvent(new Event('pagehide'));
		expect(localStorage.getItem('size')).toBe('3');
	});
});
