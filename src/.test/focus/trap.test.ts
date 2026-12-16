import { afterEach, describe, expect, it } from 'vitest';
import { FocusUtils } from '../../focus/utils';

afterEach(() => {
	document.body.innerHTML = '';
});

const tab = (shiftKey = false) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }));

describe('FocusUtils.trap', () => {
	it('traz o Tab de volta quando o foco se perdeu e ignora tabindex negativo', () => {
		document.body.innerHTML = '<button id="behind"></button><div id="box" tabindex="-1"><button id="first"></button><span tabindex="-2"></span><button id="last"></button></div>';
		const release = FocusUtils.trap(document.getElementById('box')!);
		(document.activeElement as HTMLElement).blur();
		tab();
		expect(document.activeElement!.id).toBe('first');
		tab(true);
		expect(document.activeElement!.id).toBe('last');
		release();
	});

	it('só o último trap age', () => {
		document.body.innerHTML = '<div id="outer"><button id="one"></button></div><div id="inner"><button id="two"></button></div>';
		const releaseOuter = FocusUtils.trap(document.getElementById('outer')!);
		const releaseInner = FocusUtils.trap(document.getElementById('inner')!);
		tab();
		expect(document.activeElement!.id).toBe('two');
		releaseInner();
		releaseOuter();
	});
});
