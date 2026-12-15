/**
 * @internal
 */
const PRIMARY_BUTTON = 0;

/**
 * @internal
 */
const INTERACTIVE_SELECTOR = [
	'input',
	'textarea',
	'select',
	'button',
	'label',
	'a[href]',
	'[contenteditable]:not([contenteditable="false"])',
	'[role="textbox"]',
	'[role="combobox"]',
	'[role="button"]',
	'[data-no-drag]',
].join(', ');

export { PRIMARY_BUTTON, INTERACTIVE_SELECTOR };
