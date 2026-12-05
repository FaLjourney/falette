import { describe, expect, it } from 'vitest';
import type { Size } from '../src/lib/engine/types';
import arcs from '../src/lib/patterns/arcs';
import { detectDevice, deviceSize } from '../src/lib/presets/detect';
import presets from '../src/lib/presets/presets.json' with { type: 'json' };
import { writeLink, type Design, type Device } from '../src/lib/share/link';

type Preset = (typeof presets)[number];

/** Phones and tablets are the touch devices that DEV-03 reads as portrait. */
const isTouch = ({ category }: Preset) => category === 'phone' || category === 'tablet';

/** The largest whole-pixel difference that stays within 1% of a side (integer arithmetic). */
const reach = (side: number) => Math.floor(side / 100);

/** A design carrying `device`, to see whether a link can be written for it (DEV-04). */
function designWith(device: Device): Design {
	return {
		pattern: 'arcs',
		seed: '1',
		palette: ['e07a5f'],
		background: 'auto',
		mode: 'pair',
		device,
		params: {}
	};
}

/** The IDs of the presets a size matches under DEV-03: both sides within 1% of the preset's side. */
function matchingPresets({ width, height }: Size): string[] {
	return presets
		.filter(
			(p) =>
				100 * Math.abs(width - p.width) <= p.width && 100 * Math.abs(height - p.height) <= p.height
		)
		.map(({ id }) => id);
}

describe('detectDevice (DEV-03, U1)', () => {
	it('recognizes every preset from its own size', () => {
		for (const preset of presets) {
			const { id, width, height } = preset;
			expect(detectDevice({ width, height }, 1, isTouch(preset)), id).toEqual({ preset: id });
		}
	});

	it('recognizes every preset from its CSS size at a device pixel ratio of 2', () => {
		for (const preset of presets) {
			const { id, width, height } = preset;
			const screen = { width: width / 2, height: height / 2 };
			expect(detectDevice(screen, 2, isTouch(preset)), id).toEqual({ preset: id });
		}
	});

	it('reads phones and tablets as portrait, so a rotated touch device still gives the preset', () => {
		for (const preset of presets.filter(isTouch)) {
			const { id, width, height } = preset;
			expect(detectDevice({ width: height, height: width }, 1, true), id).toEqual({ preset: id });
		}
	});

	it('swaps the sides of a rotated touch device that matches no preset', () => {
		expect(detectDevice({ width: 915, height: 412 }, 2.75, true)).toEqual({
			width: 1133,
			height: 2516
		});
		expect(detectDevice({ width: 412, height: 915 }, 2.75, true)).toEqual({
			width: 1133,
			height: 2516
		});
	});

	it('reads a touch screen that is wider than tall as portrait', () => {
		expect(detectDevice({ width: 1920, height: 1080 }, 1, true)).toEqual({
			width: 1080,
			height: 1920
		});
	});

	it('keeps the sides of a device without a touch pointer as they are', () => {
		expect(detectDevice({ width: 1080, height: 1920 }, 1, false)).toEqual({
			width: 1080,
			height: 1920
		});
		expect(detectDevice({ width: 1920, height: 1080 }, 1, false)).toEqual({ preset: 'desk-fhd' });
	});

	describe('examples worked out from the formula', () => {
		const examples: {
			device: string;
			screen: Size;
			dpr: number;
			touch: boolean;
			expected: Device;
		}[] = [
			{
				device: '402 x 874 @3, touch',
				screen: { width: 402, height: 874 },
				dpr: 3,
				touch: true,
				expected: { preset: 'ios-63' }
			},
			{
				device: '440 x 956 @3, touch',
				screen: { width: 440, height: 956 },
				dpr: 3,
				touch: true,
				expected: { preset: 'ios-69' }
			},
			{
				device: '412 x 915 @2.625, touch (1082 x 2402)',
				screen: { width: 412, height: 915 },
				dpr: 2.625,
				touch: true,
				expected: { preset: 'and-fhd20' }
			},
			{
				device: '412 x 915 @2.75, touch (1133 x 2516)',
				screen: { width: 412, height: 915 },
				dpr: 2.75,
				touch: true,
				expected: { width: 1133, height: 2516 }
			},
			{
				device: '1536 x 864 @1.25',
				screen: { width: 1536, height: 864 },
				dpr: 1.25,
				touch: false,
				expected: { preset: 'desk-fhd' }
			},
			{
				device: '2560 x 1440 @1.5',
				screen: { width: 2560, height: 1440 },
				dpr: 1.5,
				touch: false,
				expected: { preset: 'desk-4k' }
			},
			{
				device: '1470 x 956 @2 (MacBook Air default scaling)',
				screen: { width: 1470, height: 956 },
				dpr: 2,
				touch: false,
				expected: { width: 2940, height: 1912 }
			}
		];

		it.each(examples)('$device', ({ screen, dpr, touch, expected }) => {
			expect(detectDevice(screen, dpr, touch)).toEqual(expected);
		});
	});

	describe('1% tolerance with integer arithmetic', () => {
		it('matches and-fhd20 (1080 x 2400) at 1090 x 2424 but not at 1091 x 2424', () => {
			expect(detectDevice({ width: 1090, height: 2424 }, 1, true)).toEqual({ preset: 'and-fhd20' });
			expect(detectDevice({ width: 1091, height: 2424 }, 1, true)).toEqual({
				width: 1091,
				height: 2424
			});
		});

		it('matches and-fhd20 at the lower edge 1070 x 2376 but not past it on either side', () => {
			expect(detectDevice({ width: 1070, height: 2376 }, 1, true)).toEqual({ preset: 'and-fhd20' });
			expect(detectDevice({ width: 1069, height: 2376 }, 1, true)).toEqual({
				width: 1069,
				height: 2376
			});
			expect(detectDevice({ width: 1070, height: 2375 }, 1, true)).toEqual({
				width: 1070,
				height: 2375
			});
		});

		it('needs both sides within 1%, not just one', () => {
			expect(detectDevice({ width: 1080, height: 2425 }, 1, true)).toEqual({
				width: 1080,
				height: 2425
			});
			expect(detectDevice({ width: 1091, height: 2400 }, 1, true)).toEqual({
				width: 1091,
				height: 2400
			});
			expect(detectDevice({ width: 1090, height: 2376 }, 1, true)).toEqual({ preset: 'and-fhd20' });
			expect(detectDevice({ width: 1070, height: 2424 }, 1, true)).toEqual({ preset: 'and-fhd20' });
		});

		it('matches a side of a fractional percent up to its whole pixels only (desk-uw 3440 x 1440)', () => {
			// 1% of 3440 is 34.4 px and 1% of 1440 is 14.4 px.
			for (const [width, height] of [
				[3474, 1454],
				[3406, 1426],
				[3474, 1426],
				[3406, 1454]
			]) {
				expect(detectDevice({ width, height }, 1, false), `${width} x ${height}`).toEqual({
					preset: 'desk-uw'
				});
			}
			for (const [width, height] of [
				[3475, 1440],
				[3405, 1440],
				[3440, 1455],
				[3440, 1425]
			]) {
				expect(detectDevice({ width, height }, 1, false), `${width} x ${height}`).toEqual({
					width,
					height
				});
			}
		});

		it('accepts exactly 1% and rejects 1% plus one pixel on each side of every preset', () => {
			for (const preset of presets) {
				const { id, width, height } = preset;
				const touch = isTouch(preset);
				const sizes = [
					{ width: width + reach(width), height },
					{ width: width - reach(width), height },
					{ width, height: height + reach(height) },
					{ width, height: height - reach(height) }
				];
				for (const size of sizes) {
					expect(detectDevice(size, 1, touch), `${id} at ${size.width} x ${size.height}`).toEqual({
						preset: id
					});
				}
				const outside = [
					{ width: width + reach(width) + 1, height },
					{ width: width - reach(width) - 1, height },
					{ width, height: height + reach(height) + 1 },
					{ width, height: height - reach(height) - 1 }
				];
				for (const size of outside) {
					expect(detectDevice(size, 1, touch), `${id} at ${size.width} x ${size.height}`).toEqual(
						size
					);
				}
			}
		});
	});

	describe('size from CSS pixels and device pixel ratio', () => {
		it('rounds each physical side to a whole number', () => {
			// 500 x 1.0012 = 500.6 and 900 x 1.0012 = 901.08; 500 x 1.0008 = 500.4 and 900 x 1.0008 = 900.72
			expect(detectDevice({ width: 500, height: 900 }, 1.0012, false)).toEqual({
				width: 501,
				height: 901
			});
			expect(detectDevice({ width: 500, height: 900 }, 1.0008, false)).toEqual({
				width: 500,
				height: 901
			});
		});

		it('rounds the physical side before comparing with a preset', () => {
			// 412 x 2.625 = 1081.5 and 915 x 2.625 = 2401.875, both inside 1% of 1080 x 2400
			expect(detectDevice({ width: 412, height: 915 }, 2.625, true)).toEqual({
				preset: 'and-fhd20'
			});
		});

		it('always returns whole numbers for a size that matches no preset', () => {
			for (const dpr of [1.1, 1.25, 1.333, 1.75, 2.2, 2.625, 2.75, 3.5]) {
				const device = detectDevice({ width: 777, height: 1234 }, dpr, false);
				expect('preset' in device, `dpr ${dpr}`).toBe(false);
				const { width, height } = device as Size;
				expect(Number.isInteger(width) && Number.isInteger(height), `dpr ${dpr}`).toBe(true);
			}
		});
	});

	describe('limits of 320 to 7680 per side (DEV-04)', () => {
		it('raises sides below 320 to 320', () => {
			expect(detectDevice({ width: 200, height: 400 }, 1, false)).toEqual({
				width: 320,
				height: 400
			});
			expect(detectDevice({ width: 100, height: 100 }, 1, false)).toEqual({
				width: 320,
				height: 320
			});
		});

		it('lowers sides above 7680 to 7680', () => {
			expect(detectDevice({ width: 9000, height: 5000 }, 2, false)).toEqual({
				width: 7680,
				height: 7680
			});
			expect(detectDevice({ width: 7681, height: 1000 }, 1, false)).toEqual({
				width: 7680,
				height: 1000
			});
		});

		it('keeps sides at exactly 320 and 7680', () => {
			expect(detectDevice({ width: 320, height: 7680 }, 1, false)).toEqual({
				width: 320,
				height: 7680
			});
			expect(detectDevice({ width: 7680, height: 320 }, 1, false)).toEqual({
				width: 7680,
				height: 320
			});
		});

		it('limits the physical size, not the CSS size', () => {
			// 100 x 4 = 400 is above 320 even though the CSS side is below it
			expect(detectDevice({ width: 100, height: 600 }, 4, false)).toEqual({
				width: 400,
				height: 2400
			});
			// 4000 x 2 = 8000 is above 7680
			expect(detectDevice({ width: 4000, height: 1000 }, 2, false)).toEqual({
				width: 7680,
				height: 2000
			});
		});

		it('limits a touch device the same way and keeps it portrait', () => {
			expect(detectDevice({ width: 10000, height: 100 }, 1, true)).toEqual({
				width: 320,
				height: 7680
			});
		});
	});

	describe('values that are not usable', () => {
		const bad = [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

		function expectWithinLimits(device: Device, label: string) {
			if ('preset' in device) {
				expect(
					presets.some(({ id }) => id === device.preset),
					label
				).toBe(true);
				return;
			}
			for (const side of [device.width, device.height]) {
				expect(Number.isInteger(side) && side >= 320 && side <= 7680, label).toBe(true);
			}
		}

		it('does not throw and stays within the limits for a zero, negative or non-finite device pixel ratio', () => {
			for (const dpr of bad) {
				for (const touch of [true, false]) {
					const label = `dpr ${dpr}, touch ${touch}`;
					const device = detectDevice({ width: 1000, height: 2000 }, dpr, touch);
					expectWithinLimits(device, label);
				}
			}
		});

		it('does not throw and stays within the limits for a zero, negative or non-finite screen', () => {
			for (const width of bad) {
				for (const height of [...bad, 800]) {
					for (const touch of [true, false]) {
						const label = `screen ${width} x ${height}, touch ${touch}`;
						expectWithinLimits(detectDevice({ width, height }, 2, touch), label);
						expectWithinLimits(detectDevice({ width: height, height: width }, 2, touch), label);
					}
				}
			}
		});

		it('does not throw when both the screen and the ratio are unusable', () => {
			for (const dpr of bad) {
				const device = detectDevice({ width: Number.NaN, height: 0 }, dpr, true);
				expectWithinLimits(device, `dpr ${dpr}`);
			}
		});
	});

	describe('links (SHR-01, DEV-04)', () => {
		const screenSides = [0, 1, 100, 319, 320, 321, 500, 1080, 2400, 3000, 7679, 7680, 7681, 10000];
		const ratios = [0.5, 1, 1.25, 1.5, 2, 2.625, 3, 4];

		it('always gives a device that writeLink accepts, over a grid of sizes', () => {
			const rejected: string[] = [];
			for (const width of screenSides) {
				for (const height of screenSides) {
					for (const dpr of ratios) {
						for (const touch of [true, false]) {
							const device = detectDevice({ width, height }, dpr, touch);
							try {
								writeLink(designWith(device), arcs);
							} catch {
								rejected.push(`${width} x ${height} @${dpr} touch ${touch}`);
							}
						}
					}
				}
			}
			expect(rejected).toEqual([]);
		});

		it('writes a recognized preset as d and any other size as w and h', () => {
			const preset = writeLink(
				designWith(detectDevice({ width: 402, height: 874 }, 3, true)),
				arcs
			);
			expect(preset).toContain('&d=ios-63&');
			expect(preset).not.toMatch(/(^|&)(w|h)=/);
			const custom = writeLink(
				designWith(detectDevice({ width: 412, height: 915 }, 2.75, true)),
				arcs
			);
			expect(custom).toContain('&w=1133&h=2516&');
			expect(custom).not.toMatch(/(^|&)d=/);
		});
	});

	describe('no size matches two presets', () => {
		/** The whole pixels of one side that lie within 1% of a preset's side. */
		function span(side: number): [number, number] {
			return [side - reach(side), side + reach(side)];
		}

		it('keeps the matching ranges of every pair of presets apart on at least one side', () => {
			const overlapping: string[] = [];
			for (const [i, a] of presets.entries()) {
				for (const b of presets.slice(i + 1)) {
					const [aw0, aw1] = span(a.width);
					const [bw0, bw1] = span(b.width);
					const [ah0, ah1] = span(a.height);
					const [bh0, bh1] = span(b.height);
					const sharedWidth = Math.max(aw0, bw0) <= Math.min(aw1, bw1);
					const sharedHeight = Math.max(ah0, bh0) <= Math.min(ah1, bh1);
					if (sharedWidth && sharedHeight) overlapping.push(`${a.id} and ${b.id}`);
				}
			}
			expect(overlapping).toEqual([]);
		});

		it('returns the one matching preset, or the size itself, for every size around every preset', () => {
			const wrong: string[] = [];
			for (const preset of presets) {
				const [w0, w1] = span(preset.width);
				const [h0, h1] = span(preset.height);
				for (let width = w0 - 2; width <= w1 + 2; width++) {
					for (let height = h0 - 2; height <= h1 + 2; height++) {
						const size = { width, height };
						const matches = matchingPresets(size);
						const expected = matches.length === 1 ? { preset: matches[0] } : size;
						const device = detectDevice(size, 1, false);
						if (matches.length > 1 || JSON.stringify(device) !== JSON.stringify(expected)) {
							wrong.push(`${width} x ${height}`);
						}
					}
				}
			}
			expect(wrong).toEqual([]);
		});
	});
});

describe('deviceSize', () => {
	it('gives the Appendix A size of every preset', () => {
		for (const { id, width, height } of presets) {
			expect(deviceSize({ preset: id }), id).toEqual({ width, height });
		}
	});

	it('gives the size of a few presets as written in Appendix A', () => {
		expect(deviceSize({ preset: 'ios-69' })).toEqual({ width: 1320, height: 2868 });
		expect(deviceSize({ preset: 'ipad-pro-13' })).toEqual({ width: 2064, height: 2752 });
		expect(deviceSize({ preset: 'desk-uw' })).toEqual({ width: 3440, height: 1440 });
	});

	it('gives a custom size as it is', () => {
		expect(deviceSize({ width: 3000, height: 2000 })).toEqual({ width: 3000, height: 2000 });
		expect(deviceSize({ width: 1133, height: 2516 })).toEqual({ width: 1133, height: 2516 });
	});

	it('throws for a preset that does not exist', () => {
		expect(() => deviceSize({ preset: 'iphone-99' })).toThrow();
		expect(() => deviceSize({ preset: '' })).toThrow();
		expect(() => deviceSize({ preset: 'constructor' })).toThrow();
		expect(() => deviceSize({ preset: '__proto__' })).toThrow();
	});

	it('gives back the size that detectDevice read', () => {
		expect(deviceSize(detectDevice({ width: 402, height: 874 }, 3, true))).toEqual({
			width: 1206,
			height: 2622
		});
		expect(deviceSize(detectDevice({ width: 412, height: 915 }, 2.75, true))).toEqual({
			width: 1133,
			height: 2516
		});
		expect(deviceSize(detectDevice({ width: 100, height: 9000 }, 1, false))).toEqual({
			width: 320,
			height: 7680
		});
	});
});
