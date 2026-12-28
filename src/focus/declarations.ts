/**
 * @internal
 */
const TABBABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

/**
 * @internal
 */
const FOREIGN_LAYER_SELECTOR = '[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]';

/**
 * @internal
 */
const AUTOFOCUS_SELECTOR = '[autofocus], [data-autofocus]';

export { TABBABLE_SELECTOR, FOREIGN_LAYER_SELECTOR, AUTOFOCUS_SELECTOR };
