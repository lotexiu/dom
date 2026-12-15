/** Options of `ImageUtils.readPixels`. */
type TReadPixelsOptions = {
	/** Longest side, in pixels, of the copy that is read. Larger sources are scaled down. Default `64`. */
	readonly maximumSide?: number;
};

export type { TReadPixelsOptions };
