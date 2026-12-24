import { afterEach, describe, expect, it, vi } from 'vitest';
import { CanvasLoop } from '../../canvas/model';
import type { TCanvasProgram, TCanvasSource } from '../../canvas/types';

type TFakeCanvas = { width: number; height: number; getContext: () => unknown };

function fakeCanvas(): { canvas: TCanvasSource; context: { clearRect: ReturnType<typeof vi.fn> } } {
	const context = { clearRect: vi.fn() };
	const canvas: TFakeCanvas = { width: 0, height: 0, getContext: () => context };
	return { canvas: canvas as unknown as TCanvasSource, context };
}

afterEach(() => {
	vi.useRealTimers();
});

describe('CanvasLoop', () => {
	it('sizes the canvas by the program scale and creates the runtime on that size', () => {
		const { canvas } = fakeCanvas();
		const create = vi.fn(() => ({ frame: vi.fn() }));
		const program: TCanvasProgram = { scale: 0.5, create };
		const loop = new CanvasLoop(canvas, program, { width: 801, height: 400 });
		expect(canvas.width).toBe(400);
		expect(canvas.height).toBe(200);
		expect(create).toHaveBeenCalledWith({ width: 400, height: 200 }, expect.any(Function));
		loop.resize({ width: 100, height: 100 });
		expect(canvas.width).toBe(50);
		expect(create).toHaveBeenCalledTimes(2);
		loop.stop();
	});

	it('passes the scaled pointer and the color to the program and clears between frames', async () => {
		vi.useFakeTimers();
		const { canvas, context } = fakeCanvas();
		const frame = vi.fn();
		const pointerMove = vi.fn();
		const loop = new CanvasLoop(canvas, { scale: 0.5, create: () => ({ frame, pointerMove }) }, { width: 200, height: 100 });
		loop.pointer({ x: 100, y: 40 });
		loop.color('red');
		await vi.advanceTimersByTimeAsync(40);
		expect(pointerMove).toHaveBeenCalledWith({ x: 50, y: 20 }, undefined);
		expect(frame).toHaveBeenCalled();
		expect(frame.mock.calls[0][0]).toMatchObject({ pointer: { x: 50, y: 20 }, color: 'red', width: 100, height: 50 });
		expect(context.clearRect).toHaveBeenCalled();
		loop.stop();
	});

	it('passes the settings to every frame and redraws when they change, even when not animated', async () => {
		vi.useFakeTimers();
		const { canvas } = fakeCanvas();
		const frame = vi.fn();
		const loop = new CanvasLoop(canvas, { create: () => ({ frame }) }, { width: 10, height: 10 }, { animated: false, settings: { mode: 'dark' } });
		await vi.advanceTimersByTimeAsync(40);
		expect(frame.mock.calls.at(-1)?.[0].settings).toEqual({ mode: 'dark' });
		const drawnBefore = frame.mock.calls.length;
		loop.settings({ mode: 'light' });
		await vi.advanceTimersByTimeAsync(40);
		expect(frame.mock.calls.length).toBeGreaterThan(drawnBefore);
		expect(frame.mock.calls.at(-1)?.[0].settings).toEqual({ mode: 'light' });
		loop.stop();
	});

	it('tells the program whether it animates and draws a last frame when animation stops', async () => {
		vi.useFakeTimers();
		const { canvas } = fakeCanvas();
		const frame = vi.fn();
		const loop = new CanvasLoop(canvas, { create: () => ({ frame }) }, { width: 10, height: 10 });
		await vi.advanceTimersByTimeAsync(40);
		expect(frame.mock.calls.at(-1)?.[0].animated).toBe(true);
		loop.setAnimated(false);
		await vi.advanceTimersByTimeAsync(40);
		expect(frame.mock.calls.at(-1)?.[0].animated).toBe(false);
		const drawnWhenStopped = frame.mock.calls.length;
		await vi.advanceTimersByTimeAsync(200);
		expect(frame.mock.calls.length).toBe(drawnWhenStopped);
		loop.stop();
	});

	it('draws fewer pixels at a lower resolution without changing the size the program sees', () => {
		const setTransform = vi.fn();
		const canvas = { width: 0, height: 0, getContext: () => ({ clearRect: vi.fn(), setTransform }) } as unknown as TCanvasSource;
		const create = vi.fn(() => ({ frame: vi.fn() }));
		const loop = new CanvasLoop(canvas, { create }, { width: 200, height: 100 }, { pace: { resolution: 0.5 } });
		expect(canvas.width).toBe(100);
		expect(setTransform).toHaveBeenLastCalledWith(0.5, 0, 0, 0.5, 0, 0);
		expect(create).toHaveBeenLastCalledWith({ width: 200, height: 100 }, expect.any(Function));
		loop.pace({ framesPerSecond: 30, resolution: 0.5 });
		expect(create).toHaveBeenCalledTimes(1);
		loop.pace({ resolution: 1 });
		expect(canvas.width).toBe(200);
		expect(create).toHaveBeenCalledTimes(2);
		loop.stop();
	});

	it('caps the frames by the lowest of the program and the pace', async () => {
		vi.useFakeTimers();
		const { canvas } = fakeCanvas();
		const frame = vi.fn();
		const loop = new CanvasLoop(canvas, { framesPerSecond: 20, create: () => ({ frame }) }, { width: 10, height: 10 }, { pace: { framesPerSecond: 60 } });
		await vi.advanceTimersByTimeAsync(1000);
		expect(frame.mock.calls.length).toBeLessThanOrEqual(21);
		frame.mockClear();
		loop.pace({ framesPerSecond: 5 });
		await vi.advanceTimersByTimeAsync(1000);
		expect(frame.mock.calls.length).toBeLessThanOrEqual(6);
		expect(frame.mock.calls.length).toBeGreaterThan(2);
		loop.stop();
	});

	it('gives empty settings when none were passed', async () => {
		vi.useFakeTimers();
		const { canvas } = fakeCanvas();
		const frame = vi.fn();
		const loop = new CanvasLoop(canvas, { create: () => ({ frame }) }, { width: 10, height: 10 });
		await vi.advanceTimersByTimeAsync(40);
		expect(frame.mock.calls[0][0].settings).toEqual({});
		loop.stop();
	});

	it('keeps the previous frame when the program asks for it', async () => {
		vi.useFakeTimers();
		const { canvas, context } = fakeCanvas();
		const loop = new CanvasLoop(canvas, { keepsPreviousFrame: true, create: () => ({ frame: vi.fn() }) }, { width: 10, height: 10 });
		await vi.advanceTimersByTimeAsync(40);
		expect(context.clearRect).not.toHaveBeenCalled();
		loop.stop();
	});

	it('throws when the canvas has no 2D context', () => {
		const canvas = { width: 0, height: 0, getContext: () => null } as unknown as TCanvasSource;
		expect(() => new CanvasLoop(canvas, { create: () => ({ frame: vi.fn() }) }, { width: 1, height: 1 })).toThrow();
	});
});
