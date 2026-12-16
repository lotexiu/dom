import { FILE_DEFAULTS } from './declarations';
import type { TChooseFileOptions } from './types';

/**
 * Saves content as a file and asks the person for a file, without leaving any element in the page.
 * @example
 * FileUtils.download('preset.json', JSON.stringify(preset), 'application/json')
 * const file = await FileUtils.choose({ accept: '.json' })
 * const text = await file?.text()
 */
class FileUtils {
	/**
	 * Starts a download of `content` as a file called `name`.
	 */
	static download(name: string, content: BlobPart, type: string = FILE_DEFAULTS.DOWNLOAD_TYPE): void {
		const address = URL.createObjectURL(new Blob([content], { type }));
		const link = document.createElement('a');
		link.href = address;
		link.download = name;
		link.click();
		setTimeout(() => URL.revokeObjectURL(address), FILE_DEFAULTS.REVOKE_DELAY_MILLISECONDS);
	}

	/**
	 * Opens the file dialog. Resolves with the chosen file, or `undefined` when the dialog is closed without one.
	 * Browsers only open it from a user gesture, such as a click.
	 */
	static choose(options: TChooseFileOptions = {}): Promise<File | undefined> {
		return new Promise((resolve) => {
			const input = document.createElement('input');
			input.type = 'file';
			input.accept = options.accept ?? '';
			input.addEventListener('change', () => resolve(input.files?.[0]), { once: true });
			input.addEventListener('cancel', () => resolve(undefined), { once: true });
			input.click();
		});
	}
}

export { FileUtils };
