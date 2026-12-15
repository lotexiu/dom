import { afterEach, describe, expect, it, vi } from 'vitest';
import { ImageUtils } from '../../image/utils';

afterEach(() => {
	vi.unstubAllGlobals();
});

function stubOffscreenCanvas(drawImage = vi.fn()) {
	const created: { width: number; height: number }[] = [];
	class FakeOffscreenCanvas {
		constructor(width: number, height: number) {
			created.push({ width, height });
		}
		getContext() {
			return { drawImage, getImageData: (_left: number, _top: number, width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }) };
		}
	}
	vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);
	return { created, drawImage };
}

describe('ImageUtils.sizeOf', () => {
	it('reads the natural size of images, the frame size of videos and the size of canvases', () => {
		expect(ImageUtils.sizeOf({ naturalWidth: 400, naturalHeight: 300 } as unknown as CanvasImageSource)).toEqual({ width: 400, height: 300 });
		expect(ImageUtils.sizeOf({ videoWidth: 1920, videoHeight: 1080 } as unknown as CanvasImageSource)).toEqual({ width: 1920, height: 1080 });
		expect(ImageUtils.sizeOf({ width: 50, height: 20 } as unknown as CanvasImageSource)).toEqual({ width: 50, height: 20 });
	});

	it('is undefined while the source has no size', () => {
		expect(ImageUtils.sizeOf({ naturalWidth: 0, naturalHeight: 0 } as unknown as CanvasImageSource)).toBeUndefined();
		expect(ImageUtils.sizeOf({ videoWidth: 0, videoHeight: 0 } as unknown as CanvasImageSource)).toBeUndefined();
	});
});

describe('ImageUtils.readPixels', () => {
	it('scales a large source so its longest side is the maximum', () => {
		const { created, drawImage } = stubOffscreenCanvas();
		const pixels = ImageUtils.readPixels({ naturalWidth: 1000, naturalHeight: 500 } as unknown as CanvasImageSource, { maximumSide: 100 });
		expect(created).toEqual([{ width: 100, height: 50 }]);
		expect(pixels?.width).toBe(100);
		expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 100, 50);
	});

	it('never enlarges a small source', () => {
		const { created } = stubOffscreenCanvas();
		ImageUtils.readPixels({ naturalWidth: 20, naturalHeight: 10 } as unknown as CanvasImageSource);
		expect(created).toEqual([{ width: 20, height: 10 }]);
	});

	it('is undefined without size and when the canvas refuses to be read', () => {
		stubOffscreenCanvas();
		expect(ImageUtils.readPixels({ naturalWidth: 0, naturalHeight: 0 } as unknown as CanvasImageSource)).toBeUndefined();
		stubOffscreenCanvas(vi.fn(() => {
			throw new Error('tainted');
		}));
		expect(ImageUtils.readPixels({ naturalWidth: 10, naturalHeight: 10 } as unknown as CanvasImageSource)).toBeUndefined();
	});
});
