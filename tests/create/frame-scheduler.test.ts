import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	createFrameScheduler,
	type FrameEnvironment
} from '../../src/lib/components/create/frame-scheduler';

const MEASURE = 'falette:render';

/** Frame functions the test steers: a frame runs only when `flush()` says so. */
function fakeFrames() {
	let nextHandle = 1;
	let clock = 0;
	const waiting = new Map<number, () => void>();
	const environment: FrameEnvironment = {
		requestFrame(callback) {
			const handle = nextHandle++;
			waiting.set(handle, callback);
			return handle;
		},
		cancelFrame(handle) {
			waiting.delete(handle);
		},
		now: () => clock
	};
	return {
		environment,
		/** Frames asked for and neither run nor cancelled. */
		waiting: () => waiting.size,
		/** Runs every waiting frame, as the browser does at the next frame. */
		flush() {
			const callbacks = [...waiting.values()];
			waiting.clear();
			for (const callback of callbacks) callback();
		},
		/** Moves the clock `now()` reads. */
		advance(ms: number) {
			clock += ms;
		}
	};
}

const measures = () => performance.getEntriesByName(MEASURE, 'measure');

beforeEach(() => {
	performance.clearMeasures();
});

afterEach(() => {
	performance.clearMeasures();
});

describe('createFrameScheduler (ENG-07)', () => {
	it('does not run before the frame', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		createFrameScheduler(run, frames.environment).schedule();
		expect(run).not.toHaveBeenCalled();
		expect(frames.waiting()).toBe(1);
	});

	it('runs once for many schedule() calls before the frame', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		const scheduler = createFrameScheduler(run, frames.environment);
		for (let i = 0; i < 50; i++) scheduler.schedule();
		expect(run).not.toHaveBeenCalled();
		expect(frames.waiting()).toBe(1);
		frames.flush();
		expect(run).toHaveBeenCalledTimes(1);
	});

	it('runs again for a schedule() in a later frame', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		const scheduler = createFrameScheduler(run, frames.environment);
		scheduler.schedule();
		scheduler.schedule();
		frames.flush();
		expect(run).toHaveBeenCalledTimes(1);

		scheduler.schedule();
		scheduler.schedule();
		scheduler.schedule();
		frames.flush();
		expect(run).toHaveBeenCalledTimes(2);

		scheduler.schedule();
		frames.flush();
		expect(run).toHaveBeenCalledTimes(3);
	});

	it('does not run a frame nobody asked for', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		const scheduler = createFrameScheduler(run, frames.environment);
		scheduler.schedule();
		frames.flush();
		frames.flush();
		frames.flush();
		expect(run).toHaveBeenCalledTimes(1);
	});

	it('does not run when nothing was scheduled', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		createFrameScheduler(run, frames.environment);
		frames.flush();
		expect(run).not.toHaveBeenCalled();
		expect(frames.waiting()).toBe(0);
	});

	it('keeps separate schedulers apart', () => {
		const frames = fakeFrames();
		const first = vi.fn();
		const second = vi.fn();
		const one = createFrameScheduler(first, frames.environment);
		createFrameScheduler(second, frames.environment);
		one.schedule();
		frames.flush();
		expect(first).toHaveBeenCalledTimes(1);
		expect(second).not.toHaveBeenCalled();
	});

	describe('cancel()', () => {
		it('drops a run that is waiting', () => {
			const frames = fakeFrames();
			const run = vi.fn();
			const scheduler = createFrameScheduler(run, frames.environment);
			scheduler.schedule();
			scheduler.cancel();
			expect(frames.waiting()).toBe(0);
			frames.flush();
			expect(run).not.toHaveBeenCalled();
			expect(measures()).toHaveLength(0);
		});

		it('lets a later schedule() run', () => {
			const frames = fakeFrames();
			const run = vi.fn();
			const scheduler = createFrameScheduler(run, frames.environment);
			scheduler.schedule();
			scheduler.cancel();
			scheduler.schedule();
			scheduler.schedule();
			expect(frames.waiting()).toBe(1);
			frames.flush();
			expect(run).toHaveBeenCalledTimes(1);
		});

		it('does nothing when no run is waiting', () => {
			const frames = fakeFrames();
			const run = vi.fn();
			const scheduler = createFrameScheduler(run, frames.environment);
			expect(() => scheduler.cancel()).not.toThrow();
			scheduler.schedule();
			frames.flush();
			scheduler.cancel();
			scheduler.cancel();
			expect(run).toHaveBeenCalledTimes(1);
			scheduler.schedule();
			frames.flush();
			expect(run).toHaveBeenCalledTimes(2);
		});

		it('can be called again after a cancelled run', () => {
			const frames = fakeFrames();
			const run = vi.fn();
			const scheduler = createFrameScheduler(run, frames.environment);
			for (let i = 0; i < 3; i++) {
				scheduler.schedule();
				scheduler.cancel();
			}
			frames.flush();
			expect(run).not.toHaveBeenCalled();
			scheduler.schedule();
			frames.flush();
			expect(run).toHaveBeenCalledTimes(1);
		});
	});

	describe('a run that throws', () => {
		it('does not block the next schedule()', () => {
			const frames = fakeFrames();
			const run = vi
				.fn<() => void>()
				.mockImplementationOnce(() => {
					throw new Error('render failed');
				})
				.mockImplementation(() => {});
			const scheduler = createFrameScheduler(run, frames.environment);
			scheduler.schedule();
			expect(() => frames.flush()).toThrow('render failed');
			expect(run).toHaveBeenCalledTimes(1);

			scheduler.schedule();
			expect(frames.waiting()).toBe(1);
			frames.flush();
			expect(run).toHaveBeenCalledTimes(2);
		});

		it('still works after a cancel() that follows the failed run', () => {
			const frames = fakeFrames();
			const run = vi
				.fn<() => void>()
				.mockImplementationOnce(() => {
					throw new Error('render failed');
				})
				.mockImplementation(() => {});
			const scheduler = createFrameScheduler(run, frames.environment);
			scheduler.schedule();
			expect(() => frames.flush()).toThrow();
			scheduler.cancel();
			scheduler.schedule();
			frames.flush();
			expect(run).toHaveBeenCalledTimes(2);
		});
	});

	describe('performance measures', () => {
		it('adds one falette:render measure for each run', () => {
			const frames = fakeFrames();
			const scheduler = createFrameScheduler(() => {}, frames.environment);
			expect(measures()).toHaveLength(0);

			for (let i = 0; i < 3; i++) scheduler.schedule();
			frames.flush();
			expect(measures()).toHaveLength(1);

			scheduler.schedule();
			frames.flush();
			expect(measures()).toHaveLength(2);

			scheduler.schedule();
			frames.flush();
			expect(measures()).toHaveLength(3);
		});

		it('adds no measure before the frame runs', () => {
			const frames = fakeFrames();
			createFrameScheduler(() => {}, frames.environment).schedule();
			expect(measures()).toHaveLength(0);
		});

		it('times the run with the clock it is given', () => {
			const frames = fakeFrames();
			const scheduler = createFrameScheduler(() => frames.advance(12.5), frames.environment);
			frames.advance(1000);
			scheduler.schedule();
			frames.flush();
			const [entry] = measures();
			expect(entry.name).toBe(MEASURE);
			expect(entry.entryType).toBe('measure');
			expect(entry.startTime).toBeCloseTo(1000, 6);
			expect(entry.duration).toBeCloseTo(12.5, 6);
		});

		it('clears the entries when 200 have piled up, and the latest run still has its own', () => {
			const frames = fakeFrames();
			const scheduler = createFrameScheduler(() => {}, frames.environment);
			const counts: number[] = [];
			for (let i = 0; i < 650; i++) {
				scheduler.schedule();
				frames.flush();
				counts.push(measures().length);
			}
			// Nothing is cleared early: after n runs there are n entries, up to the limit.
			for (let n = 1; n <= 199; n++) expect(counts[n - 1], `after run ${n}`).toBe(n);
			// The run that finds 200 entries clears them first, so the count never passes 200.
			expect(Math.max(...counts)).toBe(200);
			expect(counts[counts.length - 1]).toBeLessThan(650);
			expect(counts.some((count, i) => i > 0 && count < counts[i - 1])).toBe(true);
			// The run that just finished always leaves its measure.
			expect(Math.min(...counts)).toBeGreaterThanOrEqual(1);
		});

		it('clears only its own entries when the limit is reached', () => {
			performance.measure('falette:other');
			try {
				const frames = fakeFrames();
				const scheduler = createFrameScheduler(() => {}, frames.environment);
				for (let i = 0; i < 230; i++) {
					scheduler.schedule();
					frames.flush();
				}
				expect(performance.getEntriesByName('falette:other', 'measure')).toHaveLength(1);
			} finally {
				performance.clearMeasures('falette:other');
			}
		});

		it('keeps adding entries after the clear', () => {
			const frames = fakeFrames();
			const scheduler = createFrameScheduler(() => {}, frames.environment);
			for (let i = 0; i < 230; i++) {
				scheduler.schedule();
				frames.flush();
			}
			const afterClear = measures().length;
			expect(afterClear).toBeLessThan(230);
			scheduler.schedule();
			frames.flush();
			expect(measures()).toHaveLength(afterClear + 1);
		});
	});

	it('uses requestAnimationFrame and performance.now by default', () => {
		const callbacks: (() => void)[] = [];
		vi.stubGlobal('requestAnimationFrame', (callback: () => void) => callbacks.push(callback));
		vi.stubGlobal('cancelAnimationFrame', () => {});
		try {
			const run = vi.fn();
			const scheduler = createFrameScheduler(run);
			scheduler.schedule();
			scheduler.schedule();
			expect(callbacks).toHaveLength(1);
			expect(run).not.toHaveBeenCalled();
			callbacks[0]();
			expect(run).toHaveBeenCalledTimes(1);
			expect(measures()).toHaveLength(1);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
