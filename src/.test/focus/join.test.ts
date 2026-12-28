import { afterEach, describe, expect, it } from 'vitest';
import { FocusUtils } from '../../focus/utils';

afterEach(() => {
	document.body.innerHTML = '';
});

const element = (id: string) => document.getElementById(id)!;
const focused = () => document.activeElement!.id;
const tab = (shiftKey = false) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }));
const page = (content = '<button id="first"></button><button id="last"></button>') => {
	document.body.innerHTML = `<button id="opener"></button><button id="next"></button><div id="content" tabindex="-1">${content}</div>`;
	element('opener').focus();
	return FocusUtils.join(element('content'), element('opener'));
};

describe('FocusUtils.join', () => {
	it('enters the content from the opener and leaves to what comes after it', () => {
		const release = page();
		expect(focused()).toBe('opener');
		tab();
		expect(focused()).toBe('first');
		element('last').focus();
		tab();
		expect(focused()).toBe('next');
		release();
		expect(focused()).toBe('next');
	});

	it('goes back to the opener with Shift+Tab and lets the browser move inside the content', () => {
		const release = page();
		element('first').focus();
		expect(tab()).toBe(true);
		expect(focused()).toBe('first');
		tab(true);
		expect(focused()).toBe('opener');
		expect(tab(true)).toBe(true);
		release();
	});

	it('gives the focus back when released from inside, even after the content left the page', () => {
		const release = page();
		tab();
		element('content').remove();
		expect(document.activeElement).toBe(document.body);
		release();
		expect(focused()).toBe('opener');
	});

	it('moves the focus in only when an element is marked for it', () => {
		const release = page('<button id="close"></button><input id="search" data-autofocus>');
		expect(focused()).toBe('search');
		release();
		expect(focused()).toBe('opener');
	});

	it('focuses the content itself when it has nothing to reach with Tab', () => {
		const release = page('only text');
		tab();
		expect(focused()).toBe('content');
		tab();
		expect(focused()).toBe('next');
		release();
	});

	it('stays inside the modal dialog that holds the opener', () => {
		document.body.innerHTML = '<div id="dialog" aria-modal="true"><button id="start"></button><button id="opener"></button></div><button id="behind"></button><div id="content"><button id="inner"></button></div>';
		const releaseTrap = FocusUtils.trap(element('dialog'));
		element('opener').focus();
		const release = FocusUtils.join(element('content'), element('opener'));
		tab();
		expect(focused()).toBe('inner');
		tab();
		expect(focused()).toBe('start');
		release();
		releaseTrap();
	});
});
