import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	chooseArrangement,
	imageWidth,
	LAYOUT,
	stageProperties,
	type Arrangement,
	type StageSize
} from '../../src/lib/components/create/layout';
import presets from '../../src/lib/presets/presets.json' with { type: 'json' };

/** Gap between the two columns, `--space-7` in the stage's CSS. */
const GAP = 48;

const stage = (width: number, height: number): StageSize => ({ width, height });

/** Width over height of a preset, as Preview computes the ratio of a wallpaper. */
function ratioOf(id: string): number {
	const preset = presets.find((candidate) => candidate.id === id)!;
	return preset.width / preset.height;
}

const PHONE = ratioOf('ios-63');
const WIDESCREEN = 16 / 9;
const ULTRAWIDE = ratioOf('desk-uw');

describe('LAYOUT constants (MODE-03, docs/design-system/implementation.md)', () => {
	it('has the sizes of the Create artboard', () => {
		expect(LAYOUT).toEqual({ frame: 12, shadow: 8, captionStacked: 132, captionSide: 56 });
	});
});

describe('imageWidth', () => {
	it('is the smaller of the width and height limits when tiles sit side by side', () => {
		// Width limit: (1000 - 48 - 8) / 2 - 12 = 460. Height limit: (600 - 56 - 8 - 12) * ratio.
		expect(imageWidth(stage(1000, 600), 0.5, GAP, 'side')).toBe(262);
		expect(imageWidth(stage(1000, 600), WIDESCREEN, GAP, 'side')).toBe(460);
	});

	it('is the smaller of the width and height limits when tiles are stacked', () => {
		// Width limit: 1000 - 8 - 12 = 980. Height limit: (600 - 132 - 8 - 24) / 2 * ratio = 218 * ratio.
		expect(imageWidth(stage(1000, 600), 0.5, GAP, 'stacked')).toBe(109);
		expect(imageWidth(stage(1000, 600), WIDESCREEN, GAP, 'stacked')).toBeCloseTo((218 * 16) / 9, 6);
	});

	it('limits a stacked image to the stage width minus shadow and frame when the height allows more', () => {
		// Height limit: (2000 - 164) / 2 * 2 = 1836, so the width limit 1000 - 20 = 980 is the one.
		expect(imageWidth(stage(1000, 2000), 2, GAP, 'stacked')).toBe(980);
	});

	it('limits a side image to the column width when the height allows more', () => {
		// Width limit: (700 - 48 - 8) / 2 - 12 = 310. Height limit: (900 - 76) * 16/9 is far larger.
		expect(imageWidth(stage(700, 900), WIDESCREEN, GAP, 'side')).toBe(310);
	});

	it('limits a stacked ultrawide image by the height', () => {
		// 32:9 wallpaper on 1200 × 800: height limit (800 - 164) / 2 * 32/9 = 318 * 32/9.
		expect(imageWidth(stage(1200, 800), 32 / 9, GAP, 'stacked')).toBeCloseTo((318 * 32) / 9, 6);
		expect(imageWidth(stage(1200, 800), 32 / 9, GAP, 'side')).toBe(560);
	});

	it('scales the height limit with the ratio of the wallpaper', () => {
		// Phone on 1200 × 700: side height limit (700 - 76) * ratio, stacked (700 - 164) / 2 * ratio.
		expect(imageWidth(stage(1200, 700), PHONE, GAP, 'side')).toBeCloseTo(624 * PHONE, 6);
		expect(imageWidth(stage(1200, 700), PHONE, GAP, 'stacked')).toBeCloseTo(268 * PHONE, 6);
	});

	it('takes the gap off the side width only', () => {
		const wide = stage(1000, 2000);
		// Width limit of side: (1000 - gap - 8) / 2 - 12, so a 48 px gap costs 24 px more than none.
		expect(imageWidth(wide, 2, 0, 'side')).toBe(484);
		expect(imageWidth(wide, 2, GAP, 'side')).toBe(460);
		expect(imageWidth(wide, 2, 0, 'stacked')).toBe(imageWidth(wide, 2, GAP, 'stacked'));
	});

	it('is 0 and never negative when the stage is too small', () => {
		for (const arrangement of ['side', 'stacked'] as const) {
			expect(imageWidth(stage(0, 0), 1, GAP, arrangement)).toBe(0);
			expect(imageWidth(stage(10, 10), 1, GAP, arrangement)).toBe(0);
			expect(imageWidth(stage(20, 5000), 1, GAP, 'side')).toBe(0);
			expect(imageWidth(stage(-50, -50), 0.5, GAP, arrangement)).toBe(0);
		}
		expect(imageWidth(stage(5000, 100), 1, GAP, 'stacked')).toBe(0);
		expect(imageWidth(stage(5000, 50), 1, GAP, 'side')).toBe(0);
	});

	it('is 0 exactly at the limit where the frame and shadow use up all the room', () => {
		// Side: 56 + 8 + 12 = 76 px of height, and 48 + 8 + 2 * 12 = 80 px of width.
		expect(imageWidth(stage(1000, 76), 1, GAP, 'side')).toBe(0);
		expect(imageWidth(stage(80, 1000), 1, GAP, 'side')).toBe(0);
		// Stacked: 132 + 8 + 24 = 164 px of height, and 8 + 12 = 20 px of width.
		expect(imageWidth(stage(1000, 164), 1, GAP, 'stacked')).toBe(0);
		expect(imageWidth(stage(20, 1000), 1, GAP, 'stacked')).toBe(0);
	});

	it('is finite and not negative over a grid of stages, ratios and gaps', () => {
		for (const width of [0, 40, 320, 800, 1440, 3000]) {
			for (const height of [0, 60, 200, 600, 1000, 2000]) {
				for (const ratio of [0.3, 0.46, 1, 1.78, 3.5]) {
					for (const gap of [0, 24, 48]) {
						for (const arrangement of ['side', 'stacked'] as const) {
							const result = imageWidth(stage(width, height), ratio, gap, arrangement);
							expect(Number.isFinite(result)).toBe(true);
							expect(result).toBeGreaterThanOrEqual(0);
						}
					}
				}
			}
		}
	});

	it('grows when the stage grows', () => {
		for (const arrangement of ['side', 'stacked'] as const) {
			const small = imageWidth(stage(900, 700), 1.2, GAP, arrangement);
			const taller = imageWidth(stage(900, 900), 1.2, GAP, arrangement);
			const wider = imageWidth(stage(1100, 700), 1.2, GAP, arrangement);
			expect(taller).toBeGreaterThanOrEqual(small);
			expect(wider).toBeGreaterThanOrEqual(small);
		}
	});
});

describe('chooseArrangement (MODE-03)', () => {
	it('puts a phone side by side on a desktop stage', () => {
		expect(chooseArrangement(stage(1200, 700), PHONE, GAP)).toBe('side');
		expect(chooseArrangement(stage(1440, 800), PHONE, GAP)).toBe('side');
		expect(chooseArrangement(stage(1000, 600), 0.5, GAP)).toBe('side');
	});

	it('stacks an ultrawide wallpaper', () => {
		expect(chooseArrangement(stage(1200, 700), ULTRAWIDE, GAP)).toBe('stacked');
		expect(chooseArrangement(stage(1200, 800), 32 / 9, GAP)).toBe('stacked');
	});

	it('puts a 16:9 wallpaper side by side on a wide stage and stacks it on a tall one', () => {
		// Side 660 against stacked 476: side makes both images larger.
		expect(chooseArrangement(stage(1400, 700), WIDESCREEN, GAP)).toBe('side');
		// Side 310 against stacked 654: stacked makes both images larger.
		expect(chooseArrangement(stage(700, 900), WIDESCREEN, GAP)).toBe('stacked');
	});

	it('follows the larger image and not the orientation of the wallpaper (MODE-03)', () => {
		// A landscape wallpaper goes side by side when that is larger.
		expect(chooseArrangement(stage(1000, 600), WIDESCREEN, GAP)).toBe('side');
		// A portrait wallpaper is stacked on a narrow, tall stage, where stacking is larger.
		expect(chooseArrangement(stage(300, 1500), PHONE, GAP)).toBe('stacked');
	});

	it('stacks a near-square wallpaper or sits it side by side depending on the stage', () => {
		for (const ratio of [0.98, 1, 1.02]) {
			expect(chooseArrangement(stage(1400, 600), ratio, GAP), `wide ${ratio}`).toBe('side');
			expect(chooseArrangement(stage(500, 1400), ratio, GAP), `tall ${ratio}`).toBe('stacked');
		}
	});

	it('picks whichever arrangement gives the larger image, for every stage and ratio', () => {
		for (const width of [300, 500, 800, 1200, 1600, 2400]) {
			for (const height of [300, 500, 700, 900, 1400]) {
				for (const ratio of [0.3, PHONE, 0.75, 1.0001, 1.33, WIDESCREEN, ULTRAWIDE, 3.56]) {
					const side = imageWidth(stage(width, height), ratio, GAP, 'side');
					const stacked = imageWidth(stage(width, height), ratio, GAP, 'stacked');
					const chosen = chooseArrangement(stage(width, height), ratio, GAP);
					const message = `${width} × ${height} ratio ${ratio}: side ${side}, stacked ${stacked}`;
					if (side > stacked) expect(chosen, message).toBe('side');
					else if (stacked > side) expect(chosen, message).toBe('stacked');
					else expect(chosen, message).toBe(ratio > 1 ? 'stacked' : 'side');
				}
			}
		}
	});

	it('depends on the gap: a wider gap can tip a side-by-side choice to stacked', () => {
		// Ratio 1, 400 px stage: side width (400 - gap - 8) / 2 - 12, stacked height limit (H - 164) / 2.
		const narrow = stage(400, 483);
		expect(chooseArrangement(narrow, 1, 0)).toBe('side');
		expect(chooseArrangement(narrow, 1, 120)).toBe('stacked');
	});

	describe('on an exact tie', () => {
		// Each stage is built so both widths come out the same whole number.
		it('sits a square wallpaper side by side (gap 0: both 184)', () => {
			const tie = stage(400, 532);
			expect(imageWidth(tie, 1, 0, 'side')).toBe(184);
			expect(imageWidth(tie, 1, 0, 'stacked')).toBe(184);
			expect(chooseArrangement(tie, 1, 0)).toBe('side');
		});

		it('sits a square wallpaper side by side with a 48 px gap (both 160)', () => {
			const tie = stage(400, 484);
			expect(imageWidth(tie, 1, GAP, 'side')).toBe(160);
			expect(imageWidth(tie, 1, GAP, 'stacked')).toBe(160);
			expect(chooseArrangement(tie, 1, GAP)).toBe('side');
		});

		it('sits a portrait wallpaper side by side (ratio 0.5, gap 0: both 184)', () => {
			const tie = stage(400, 900);
			expect(imageWidth(tie, 0.5, 0, 'side')).toBe(184);
			expect(imageWidth(tie, 0.5, 0, 'stacked')).toBe(184);
			expect(chooseArrangement(tie, 0.5, 0)).toBe('side');
		});

		it('stacks a landscape wallpaper (ratio 2, gap 0: both 184)', () => {
			const tie = stage(400, 348);
			expect(imageWidth(tie, 2, 0, 'side')).toBe(184);
			expect(imageWidth(tie, 2, 0, 'stacked')).toBe(184);
			expect(chooseArrangement(tie, 2, 0)).toBe('stacked');
		});

		it('stacks a landscape wallpaper with a 48 px gap (ratio 2: both 160)', () => {
			const tie = stage(400, 324);
			expect(imageWidth(tie, 2, GAP, 'side')).toBe(160);
			expect(imageWidth(tie, 2, GAP, 'stacked')).toBe(160);
			expect(chooseArrangement(tie, 2, GAP)).toBe('stacked');
		});

		it('stacks a wallpaper only a little wider than square (ratio 1.5, gap 0: both 192)', () => {
			const tie = stage(416, 420);
			expect(imageWidth(tie, 1.5, 0, 'side')).toBe(192);
			expect(imageWidth(tie, 1.5, 0, 'stacked')).toBe(192);
			expect(chooseArrangement(tie, 1.5, 0)).toBe('stacked');
		});

		it('stacks a landscape wallpaper and sits a portrait one side by side on a stage too small for either', () => {
			for (const small of [stage(0, 0), stage(10, 10), stage(50, 50), stage(-10, 300)]) {
				expect(imageWidth(small, 1.5, GAP, 'side')).toBe(0);
				expect(imageWidth(small, 1.5, GAP, 'stacked')).toBe(0);
				expect(chooseArrangement(small, 1.5, GAP), 'landscape').toBe('stacked');
				expect(chooseArrangement(small, ULTRAWIDE, GAP), 'ultrawide').toBe('stacked');
				expect(chooseArrangement(small, PHONE, GAP), 'portrait').toBe('side');
				expect(chooseArrangement(small, 1, GAP), 'square').toBe('side');
			}
		});
	});

	describe('next to a tie, the larger image wins over the orientation', () => {
		it('picks stacked for a square wallpaper when stacking is 0.5 px larger', () => {
			// Stacked limit (485 - 164) / 2 = 160.5 against side 160.
			expect(chooseArrangement(stage(400, 485), 1, GAP)).toBe('stacked');
			expect(chooseArrangement(stage(400, 484), 1, GAP)).toBe('side');
			expect(chooseArrangement(stage(400, 483), 1, GAP)).toBe('side');
		});

		it('picks side for a landscape wallpaper when side is larger by 1 px', () => {
			// Stacked limit (323 - 164) = 159 against side 160.
			expect(chooseArrangement(stage(400, 323), 2, GAP)).toBe('side');
			expect(chooseArrangement(stage(400, 324), 2, GAP)).toBe('stacked');
			expect(chooseArrangement(stage(400, 325), 2, GAP)).toBe('stacked');
		});

		it('picks stacked for a portrait wallpaper when stacked is larger', () => {
			// Ratio 0.5, gap 0: side (400 - 32) / 2 = 184, stacked (H - 164) / 4. Larger from H = 901.
			expect(chooseArrangement(stage(400, 901), 0.5, 0)).toBe('stacked');
			expect(chooseArrangement(stage(400, 899), 0.5, 0)).toBe('side');
		});

		it('picks side when only side has any room, whatever the orientation', () => {
			// 5000 × 100: stacked has no height left, side still has 24 px of height times the ratio.
			expect(imageWidth(stage(5000, 100), 2, GAP, 'stacked')).toBe(0);
			expect(chooseArrangement(stage(5000, 100), 2, GAP)).toBe('side');
			expect(chooseArrangement(stage(5000, 100), ULTRAWIDE, GAP)).toBe('side');
		});

		it('picks stacked when only stacked has any room, whatever the orientation', () => {
			// 40 × 2000: side has no width left, stacked still has 20 px.
			expect(imageWidth(stage(40, 2000), 0.5, GAP, 'side')).toBe(0);
			expect(chooseArrangement(stage(40, 2000), 0.5, GAP)).toBe('stacked');
			expect(chooseArrangement(stage(40, 2000), PHONE, GAP)).toBe('stacked');
		});
	});

	it('returns only side or stacked', () => {
		const arrangements = new Set<Arrangement>();
		for (const width of [200, 800, 1600]) {
			for (const height of [200, 600, 1200]) {
				arrangements.add(chooseArrangement(stage(width, height), 1.2, GAP));
			}
		}
		for (const arrangement of arrangements) {
			expect(['side', 'stacked']).toContain(arrangement);
		}
	});
});

describe('stageProperties', () => {
	const px = (properties: Record<string, string>) =>
		Object.values(properties)
			.filter((value) => value.endsWith('px'))
			.map((value) => Number.parseFloat(value))
			.sort((a, b) => a - b);

	it('returns five custom properties', () => {
		const properties = stageProperties(0.46);
		expect(Object.keys(properties)).toHaveLength(5);
		for (const name of Object.keys(properties)) {
			expect(name).toMatch(/^--[a-z][a-z-]*$/);
		}
	});

	it('writes the four sizes as px values equal to the constants', () => {
		const properties = stageProperties(0.46);
		const pxValues = Object.values(properties).filter((value) => value.endsWith('px'));
		expect(new Set(pxValues)).toEqual(
			new Set([
				`${LAYOUT.frame}px`,
				`${LAYOUT.shadow}px`,
				`${LAYOUT.captionStacked}px`,
				`${LAYOUT.captionSide}px`
			])
		);
		expect(px(properties)).toEqual([8, 12, 56, 132]);
	});

	it('gives each custom property its own value, which the stage CSS reads by name', () => {
		expect(stageProperties(0.5)).toEqual({
			'--ratio': '0.5',
			'--frame': '12px',
			'--shadow': '8px',
			'--caption-stacked': '132px',
			'--caption-side': '56px'
		});
	});

	it('writes the ratio as a plain number that reads back to the ratio', () => {
		for (const ratio of [PHONE, WIDESCREEN, ULTRAWIDE, 1, 0.5]) {
			const properties = stageProperties(ratio);
			const plain = Object.values(properties).filter((value) => !value.endsWith('px'));
			expect(plain).toHaveLength(1);
			expect(plain[0]).toMatch(/^\d+(\.\d+)?$/);
			expect(Number(plain[0])).toBe(ratio);
		}
	});

	it('changes only the ratio when the ratio changes', () => {
		const first = stageProperties(0.5);
		const second = stageProperties(2);
		const changed = Object.keys(first).filter((name) => first[name] !== second[name]);
		expect(changed).toHaveLength(1);
		expect(Object.keys(second).sort()).toEqual(Object.keys(first).sort());
	});

	it('names only properties that the stage CSS of Preview.svelte reads', () => {
		const source = readFileSync(
			new URL('../../src/lib/components/create/Preview.svelte', import.meta.url),
			'utf8'
		);
		for (const name of Object.keys(stageProperties(1))) {
			expect(source, name).toContain(`var(${name}`);
		}
	});
});
