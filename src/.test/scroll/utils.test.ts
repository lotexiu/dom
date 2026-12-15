import { afterEach, describe, expect, it } from 'vitest';
import { Virtualizer } from '@lotexiu/typescript';
import { ScrollUtils } from '../../scroll/utils';

afterEach(() => {
	document.body.innerHTML = '';
});

describe('ScrollUtils.virtualize', () => {
	it('reports the scroll position and the visible length, and stops when detached', () => {
		document.body.innerHTML = '<div id="list"></div>';
		const list = document.getElementById('list')!;
		Object.defineProperty(list, 'clientHeight', { value: 300 });
		const rows = new Virtualizer({ count: 1000, itemSize: 20 });
		const stop = ScrollUtils.virtualize(list, rows);
		expect(rows.viewportSize()).toBe(300);
		list.scrollTop = 400;
		list.dispatchEvent(new Event('scroll'));
		expect(rows.scrollOffset()).toBe(400);
		stop();
		list.scrollTop = 800;
		list.dispatchEvent(new Event('scroll'));
		expect(rows.scrollOffset()).toBe(400);
	});
});
