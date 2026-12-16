/**
 * Options of `FileUtils.choose`.
 */
type TChooseFileOptions = {
	/** What the file dialog offers, as in the `accept` attribute: `'.json,application/json'`, `'audio/*'`. */
	readonly accept?: string;
};

export type { TChooseFileOptions };
