import { IMAGE_DEFAULTS } from './declarations';
import type { TReadPixelsOptions } from './types';

type TSizedSource = { readonly videoWidth?: number; readonly videoHeight?: number; readonly naturalWidth?: number; readonly naturalHeight?: number; readonly width?: number; readonly height?: number };

/**
 * Reads pixels from what the browser can draw (an image, a video frame, a canvas, a bitmap), so headless code that works on pixels,
 * such as `ColorExtractionUtils` from `@lotexiu/typescript`, never needs to touch the DOM itself.
 * @example
 * const pixels = ImageUtils.readPixels(imageElement)
 * const colors = ColorExtractionUtils.extract(pixels.data)
 */
class ImageUtils {
	/**
	 * A small scaled copy of `source` as `ImageData`. `undefined` when the source has no size yet (an image still loading, a video
	 * without a frame), when it is cross-origin without permission (the canvas would be tainted), or when there is no canvas.
	 */
	static readPixels(source: CanvasImageSource, options: TReadPixelsOptions = {}): ImageData | undefined {
		const size = ImageUtils.sizeOf(source);
		if (size === undefined) return undefined;
		const maximumSide = options.maximumSide ?? IMAGE_DEFAULTS.MAXIMUM_SIDE;
		const scale = Math.min(1, maximumSide / Math.max(size.width, size.height));
		const width = Math.max(1, Math.round(size.width * scale));
		const height = Math.max(1, Math.round(size.height * scale));
		const context = ImageUtils.#createContext(width, height);
		if (context === undefined) return undefined;
		try {
			context.drawImage(source, 0, 0, width, height);
			return context.getImageData(0, 0, width, height);
		} catch {
			return undefined;
		}
	}

	/** Natural size of a drawable source, or `undefined` while it has none. */
	static sizeOf(source: CanvasImageSource): { readonly width: number; readonly height: number } | undefined {
		const sized = source as TSizedSource;
		const width = sized.videoWidth ?? sized.naturalWidth ?? sized.width ?? 0;
		const height = sized.videoHeight ?? sized.naturalHeight ?? sized.height ?? 0;
		return width > 0 && height > 0 ? { width, height } : undefined;
	}

	static #createContext(width: number, height: number): OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | undefined {
		if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true }) ?? undefined;
		if (typeof document === 'undefined') return undefined;
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		return canvas.getContext('2d', { willReadFrequently: true }) ?? undefined;
	}
}

export { ImageUtils };
