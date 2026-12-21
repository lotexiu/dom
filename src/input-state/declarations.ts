/**
 * @internal
 */
const INPUT_STATE_DEFAULTS = {
	PASS_KEYS: ['Tab'],
	BUTTON_BITS: [
		[1, 0],
		[2, 2],
		[4, 1],
		[8, 3],
		[16, 4],
	],
	MODIFIER_CODES: [
		['shiftKey', ['ShiftLeft', 'ShiftRight']],
		['ctrlKey', ['ControlLeft', 'ControlRight']],
		['altKey', ['AltLeft', 'AltRight']],
		['metaKey', ['MetaLeft', 'MetaRight']],
	],
} as const;

export { INPUT_STATE_DEFAULTS };
