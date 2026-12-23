import { FrameUtils } from '@lotexiu/typescript';
import type { PanZoom, TPoint, WindowFrame } from '@lotexiu/typescript';
import { INTERACTIVE_SELECTOR, PRIMARY_BUTTON } from '../pointer/declarations';
import { WHEEL_ZOOM_SPEED } from './declarations';
import type { TGestureOptions, TPointerGesture } from './types';

/** Pointer gestures on elements: tracking a press-move-release, and the ones that drive a window frame and a pan-zoom view. */
class GestureUtils {
	/**
	 * Runs `gesture` for presses on `handle`: refuses other buttons and `options.ignore` descendants, captures the pointer so the gesture
	 * survives leaving the handle, passes at most one move per animation frame and a final one on release, and turns touch scrolling off
	 * on the handle while attached. The press does not select text, and a focusable handle (a button, or `tabindex` 0 or more) still
	 * takes the focus, as a click would give it. Returns the function that detaches everything.
	 */
	static track(handle: HTMLElement, gesture: TPointerGesture, options: TGestureOptions = {}): () => void {
		const ignore = options.ignore ?? INTERACTIVE_SELECTOR;
		const previousTouchAction = handle.style.touchAction;
		let activePointer: number | undefined;
		let latest: TPoint | undefined;
		let cancelFrame: (() => void) | undefined;

		const flush = () => {
			cancelFrame = undefined;
			if (latest !== undefined) gesture.move(latest);
		};
		const start = (event: PointerEvent) => {
			if (activePointer !== undefined || event.button !== PRIMARY_BUTTON) return;
			const ignored = event.target instanceof Element ? event.target.closest(ignore) : null;
			if (ignored !== null && ignored !== handle && handle.contains(ignored)) return;
			if (!gesture.start({ x: event.clientX, y: event.clientY })) return;
			activePointer = event.pointerId;
			event.preventDefault();
			if (handle.tabIndex >= 0 && document.activeElement !== handle) handle.focus({ preventScroll: true });
			try {
				handle.setPointerCapture?.(event.pointerId);
			} catch {
				return;
			}
		};
		const move = (event: PointerEvent) => {
			if (event.pointerId !== activePointer) return;
			latest = { x: event.clientX, y: event.clientY };
			cancelFrame ??= FrameUtils.schedule(flush);
		};
		const finish = (cancelled: boolean) => {
			const pointer = activePointer;
			if (pointer === undefined) return;
			activePointer = undefined;
			cancelFrame?.();
			flush();
			latest = undefined;
			try {
				handle.releasePointerCapture?.(pointer);
			} finally {
				gesture.end(cancelled);
			}
		};
		const end = (event: PointerEvent) => {
			if (event.pointerId !== activePointer) return;
			const released = event.type === 'pointerup';
			if (released) latest = { x: event.clientX, y: event.clientY };
			finish(!released);
		};
		const lost = (event: PointerEvent) => {
			if (event.pointerId === activePointer) finish(true);
		};

		handle.style.touchAction = 'none';
		handle.addEventListener('pointerdown', start);
		handle.addEventListener('pointermove', move);
		handle.addEventListener('pointerup', end);
		handle.addEventListener('pointercancel', end);
		handle.addEventListener('lostpointercapture', lost);
		return () => {
			finish(true);
			handle.removeEventListener('pointerdown', start);
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('pointerup', end);
			handle.removeEventListener('pointercancel', end);
			handle.removeEventListener('lostpointercapture', lost);
			handle.style.touchAction = previousTouchAction;
		};
	}

	/**
	 * Wires a `WindowFrame` to the elements of a window: the `[data-window-titlebar]` moves it and each `[data-direction]` handle
	 * resizes it (the attributes `frame.parts.titlebar()` and `frame.parts.handle(direction)` give). Snapping follows the frame's options, and a
	 * cancelled pointer never snaps. Elements are found when called, so
	 * render the window first. Returns the function that detaches everything.
	 * @example
	 * const stop = GestureUtils.windowFrame(windowElement, notesFrame)
	 */
	static windowFrame(root: HTMLElement, frame: WindowFrame): () => void {
		const stops: (() => void)[] = [];
		const wire = (element: HTMLElement, gesture: Parameters<WindowFrame['startGesture']>[0]) =>
			stops.push(GestureUtils.track(element, { start: (point) => frame.startGesture(gesture, point), move: frame.pointerMove, end: (cancelled) => (cancelled ? frame.pointerCancel() : frame.pointerUp()) }));
		const own = (element: Element) => {
			const window = element.closest('[role="dialog"]');
			return window === null || window === root || !root.contains(window);
		};
		const titlebar = [...root.querySelectorAll<HTMLElement>('[data-window-titlebar]')].find(own);
		if (titlebar !== undefined) wire(titlebar, 'move');
		for (const handle of [...root.querySelectorAll<HTMLElement>('[data-direction]')].filter(own)) {
			wire(handle, handle.dataset.direction as Parameters<WindowFrame['startGesture']>[0]);
		}
		return () => stops.forEach((stop) => stop());
	}

	/**
	 * Wires a `PanZoom` to a viewport element: dragging pans, the wheel zooms around the cursor (Ctrl or pinch gestures included), and the
	 * viewport size is kept up to date. Points are relative to the element. Returns the function that detaches everything.
	 * @example
	 * const stop = GestureUtils.panZoom(viewportElement, imageView)
	 */
	static panZoom(viewport: HTMLElement, view: PanZoom): () => void {
		const relative = (point: TPoint): TPoint => {
			const bounds = viewport.getBoundingClientRect();
			return { x: point.x - bounds.left, y: point.y - bounds.top };
		};
		const stopTracking = GestureUtils.track(viewport, {
			start: (point) => view.startPan(relative(point)),
			move: (point) => view.pan(relative(point)),
			end: view.endPan,
		});
		const zoom = (event: WheelEvent) => {
			event.preventDefault();
			view.zoomAt(Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED), relative({ x: event.clientX, y: event.clientY }));
		};
		const measure = () => {
			const { width, height } = viewport.getBoundingClientRect();
			view.viewportSize.set({ width, height });
		};
		measure();
		const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
		observer?.observe(viewport);
		viewport.addEventListener('wheel', zoom, { passive: false });
		return () => {
			stopTracking();
			observer?.disconnect();
			viewport.removeEventListener('wheel', zoom);
		};
	}
}

export { GestureUtils };
