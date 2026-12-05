import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompleteDesign } from '../../src/lib/components/create/complete';
import type { FrameEnvironment } from '../../src/lib/components/create/frame-scheduler';
import {
	createQuietScheduler,
	renderThumbnail,
	THUMBNAIL_MEASURE,
	thumbnailConfig,
	TILE_SIZES,
	tileAspect,
	tileParams
} from '../../src/lib/components/create/thumbnails';
import { svgDataUri } from '../../src/lib/components/create/variants';
import { ENGINE_VERSION, render } from '../../src/lib/engine/render';
import type { PatternModule } from '../../src/lib/engine/types';
import arcs from '../../src/lib/patterns/arcs';
import gradient from '../../src/lib/patterns/gradient';
import hills from '../../src/lib/patterns/hills';
import waves from '../../src/lib/patterns/waves';
import { normalizeParams } from '../../src/lib/share/link';

const patterns: PatternModule[] = [arcs, hills, waves, gradient];

/** A design on Hills with params away from the defaults, a manual background, and a seed. */
const design: CompleteDesign = {
	pattern: 'hills',
	seed: '4242',
	palette: ['264653', '2a9d8f', 'e9c46a'],
	background: 'f4efe6',
	mode: 'pair',
	device: { preset: 'ios-63' },
	params: { layers: 9, height: 0.9, softness: 0.1 }
};

describe('tileAspect (PatternTile, answer 4, B6)', () => {
	it('4:3 in the desktop panel and 2:1 on short desktop screens', () => {
		expect(tileAspect({ desktop: true, short: false, tablet: true })).toBe('4:3');
		expect(tileAspect({ desktop: true, short: true, tablet: true })).toBe('2:1');
	});

	it('16:10 in the sheet from 600 px and 1:1 below', () => {
		expect(tileAspect({ desktop: false, short: false, tablet: true })).toBe('16:10');
		expect(tileAspect({ desktop: false, short: true, tablet: true })).toBe('16:10');
		expect(tileAspect({ desktop: false, short: false, tablet: false })).toBe('1:1');
	});

	it('renders each aspect at its own ratio', () => {
		const ratio = (aspect: keyof typeof TILE_SIZES) =>
			TILE_SIZES[aspect].width / TILE_SIZES[aspect].height;
		expect(ratio('4:3')).toBeCloseTo(4 / 3);
		expect(ratio('2:1')).toBe(2);
		expect(ratio('1:1')).toBe(1);
		expect(ratio('16:10')).toBe(1.6);
	});
});

describe('thumbnailConfig and renderThumbnail (PAT-03, answer 18 a)', () => {
	it('takes the palette, background, and seed of the design, at the size given', () => {
		const config = thumbnailConfig({
			design,
			pattern: arcs,
			params: tileParams(arcs),
			variant: 'light',
			size: TILE_SIZES['4:3']
		});
		expect(config).toEqual({
			version: ENGINE_VERSION,
			pattern: 'arcs',
			seed: '4242',
			palette: ['264653', '2a9d8f', 'e9c46a'],
			background: 'f4efe6',
			size: { width: 320, height: 240 },
			params: normalizeParams(arcs.params, {}),
			variant: 'light'
		});
	});

	it('a tile uses the default params of its pattern, never the design params', () => {
		const config = thumbnailConfig({
			design,
			pattern: hills,
			params: tileParams(hills),
			variant: 'light',
			size: TILE_SIZES['1:1']
		});
		expect(config.params).toEqual({ layers: 5, height: 0.5, softness: 0.6 });
	});

	it('the Pattern card can use the design params (answer 2 a)', () => {
		const config = thumbnailConfig({
			design,
			pattern: hills,
			params: design.params,
			variant: 'dark',
			size: TILE_SIZES['1:1']
		});
		expect(config.params).toEqual(design.params);
		expect(config.variant).toBe('dark');
	});

	for (const pattern of patterns) {
		for (const variant of ['light', 'dark'] as const) {
			it(`${pattern.id}, ${variant}: the picture is render() of that config as a data: URI`, () => {
				const input = {
					design,
					pattern,
					params: tileParams(pattern),
					variant,
					size: TILE_SIZES['16:10']
				};
				expect(renderThumbnail(input)).toBe(svgDataUri(render(thumbnailConfig(input), pattern)));
			});
		}
	}

	it('the dark tile differs from the light one only in its colors', () => {
		const input = { design, pattern: arcs, params: tileParams(arcs), size: TILE_SIZES['4:3'] };
		const light = render(thumbnailConfig({ ...input, variant: 'light' }), arcs);
		const dark = render(thumbnailConfig({ ...input, variant: 'dark' }), arcs);
		const shape = (svg: string) => svg.replace(/#[0-9a-f]{6}/gi, '#');
		expect(dark).not.toBe(light);
		expect(shape(dark)).toBe(shape(light));
	});
});

/** Frame functions the test steers: a frame runs only when `nextFrame()` says so. */
function fakeFrames() {
	let nextHandle = 1;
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
		now: () => 0
	};
	return {
		environment,
		waiting: () => waiting.size,
		nextFrame() {
			const callbacks = [...waiting.values()];
			waiting.clear();
			for (const callback of callbacks) callback();
		}
	};
}

describe('createQuietScheduler (ENG-07)', () => {
	beforeEach(() => performance.clearMeasures());
	afterEach(() => performance.clearMeasures());

	it('runs in the second frame after a change, not the first', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		createQuietScheduler(run, frames.environment).schedule();
		frames.nextFrame();
		expect(run).not.toHaveBeenCalled();
		frames.nextFrame();
		expect(run).toHaveBeenCalledTimes(1);
		expect(frames.waiting()).toBe(0);
	});

	it('runs once for many changes in one frame', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		const scheduler = createQuietScheduler(run, frames.environment);
		for (let i = 0; i < 20; i++) scheduler.schedule();
		frames.nextFrame();
		frames.nextFrame();
		frames.nextFrame();
		expect(run).toHaveBeenCalledTimes(1);
	});

	it('a change in every frame puts the run off until the changes stop', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		const scheduler = createQuietScheduler(run, frames.environment);
		for (let i = 0; i < 30; i++) {
			scheduler.schedule();
			frames.nextFrame();
		}
		expect(run).not.toHaveBeenCalled();
		frames.nextFrame();
		expect(run).toHaveBeenCalledTimes(1);
	});

	it('does not run when nothing was scheduled, and cancel drops a waiting run', () => {
		const frames = fakeFrames();
		const run = vi.fn();
		const scheduler = createQuietScheduler(run, frames.environment);
		frames.nextFrame();
		scheduler.schedule();
		scheduler.cancel();
		frames.nextFrame();
		frames.nextFrame();
		expect(run).not.toHaveBeenCalled();
		expect(frames.waiting()).toBe(0);
	});

	it(`times each run as ${THUMBNAIL_MEASURE}, never as falette:render`, () => {
		const frames = fakeFrames();
		const scheduler = createQuietScheduler(() => {}, frames.environment);
		scheduler.schedule();
		frames.nextFrame();
		frames.nextFrame();
		expect(performance.getEntriesByName(THUMBNAIL_MEASURE, 'measure')).toHaveLength(1);
		expect(performance.getEntriesByName('falette:render', 'measure')).toHaveLength(0);
	});
});
