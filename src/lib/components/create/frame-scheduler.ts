/** Name of the `performance.measure()` entry of each render (ENG-07). */
const RENDER_MEASURE = 'falette:render';

/** Entries allowed before all of them are cleared, so dragging a slider cannot grow them forever. */
const MAX_MEASURES = 200;

export interface FrameScheduler {
	/** Asks for `run()` in the next frame; calls within one frame share that single run. */
	schedule(): void;
	/** Drops a run that is waiting, e.g. when the page goes away. */
	cancel(): void;
}

export interface FrameEnvironment {
	requestFrame(callback: () => void): number;
	cancelFrame(handle: number): void;
	now(): number;
}

const browserFrames: FrameEnvironment = {
	requestFrame: (callback) => requestAnimationFrame(callback),
	cancelFrame: (handle) => cancelAnimationFrame(handle),
	now: () => performance.now()
};

/**
 * At most one render per frame (ENG-07): any number of `schedule()` calls in a frame become one
 * `run()` in the next. Each run is timed with `performance.measure(RENDER_MEASURE)`.
 */
export function createFrameScheduler(
	run: () => void,
	frames: FrameEnvironment = browserFrames
): FrameScheduler {
	let pending: number | null = null;

	function frame() {
		pending = null;
		const start = frames.now();
		run();
		if (performance.getEntriesByName(RENDER_MEASURE, 'measure').length >= MAX_MEASURES) {
			performance.clearMeasures(RENDER_MEASURE);
		}
		performance.measure(RENDER_MEASURE, { start, end: frames.now() });
	}

	return {
		schedule() {
			pending ??= frames.requestFrame(frame);
		},
		cancel() {
			if (pending !== null) {
				frames.cancelFrame(pending);
				pending = null;
			}
		}
	};
}
