import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileUtils } from '../../file/utils';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

function captureClicks() {
	const clicked: HTMLElement[] = [];
	vi.spyOn(HTMLElement.prototype, 'click').mockImplementation(function (this: HTMLElement) {
		clicked.push(this);
	});
	return clicked;
}

describe('FileUtils.download', () => {
	it('clicks a detached link with the name and releases the address afterwards', () => {
		vi.useFakeTimers();
		const createObjectURL = vi.fn(() => 'blob:preset');
		const revokeObjectURL = vi.fn();
		vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
		const clicked = captureClicks();

		FileUtils.download('preset.json', '{}', 'application/json');

		const link = clicked[0] as HTMLAnchorElement;
		expect(link.download).toBe('preset.json');
		expect(link.href).toBe('blob:preset');
		expect(link.isConnected).toBe(false);
		expect(revokeObjectURL).not.toHaveBeenCalled();
		vi.runAllTimers();
		expect(revokeObjectURL).toHaveBeenCalledWith('blob:preset');
	});
});

describe('FileUtils.choose', () => {
	it('resolves with the chosen file', async () => {
		const clicked = captureClicks();
		const chosen = FileUtils.choose({ accept: '.json' });
		const input = clicked[0] as HTMLInputElement;
		const file = new File(['{}'], 'preset.json');
		Object.defineProperty(input, 'files', { value: [file] });
		input.dispatchEvent(new Event('change'));

		expect(input.accept).toBe('.json');
		await expect(chosen).resolves.toBe(file);
	});

	it('resolves with undefined when the dialog is cancelled', async () => {
		const clicked = captureClicks();
		const chosen = FileUtils.choose();
		clicked[0].dispatchEvent(new Event('cancel'));

		await expect(chosen).resolves.toBeUndefined();
	});
});
