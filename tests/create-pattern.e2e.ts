import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { CompleteDesign } from '../src/lib/components/create/complete';
import {
	renderThumbnail,
	THUMBNAIL_SIZE,
	tileParams
} from '../src/lib/components/create/thumbnails';
import type { PatternModule, Variant } from '../src/lib/engine/types';
import en from '../src/lib/i18n/en.json' with { type: 'json' };
import id from '../src/lib/i18n/id.json' with { type: 'json' };
import arcs from '../src/lib/patterns/arcs';
import gradient from '../src/lib/patterns/gradient';
import hills from '../src/lib/patterns/hills';
import waves from '../src/lib/patterns/waves';
import { expect, test } from './helpers/site';

// Browser tests of the Pattern panel (PRD 8.1, PAT-01 to PAT-03, ENG-07, SHR-01, NFR Aksesibilitas),
// written from docs/laporan/fase-1b/05-panel-pola/rencana.md and FaL's answers there.

const PATTERNS: PatternModule[] = [arcs, hills, waves, gradient];
const PALETTE = ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'];
const HASH = `v=1&p=arcs&s=42&pal=${PALETTE.join('.')}&bg=auto&m=pair&d=ios-63&x=layers:5,curve:0.6,focus:0.5`;
const DESIGN: CompleteDesign = {
	pattern: 'arcs',
	seed: '42',
	palette: PALETTE,
	background: 'auto',
	mode: 'pair',
	device: { preset: 'ios-63' },
	params: { layers: 5, curve: 0.6, focus: 0.5 }
};
const PREVIEW = 'section[aria-label="Preview"]';
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const INTERVAL = 500;

interface Probe {
	initialLength: number;
	/** URLs given to `history.replaceState`, with the time of each call. */
	replaces: { url: string; at: number }[];
	hashchanges: number;
	frames: number;
	/** The frame count when each `falette:*` measure was taken. */
	measures: { name: string; frame: number }[];
	refuse: boolean;
}

declare global {
	interface Window {
		__pattern: Probe;
	}
}

/** Records replaceState calls, hashchange events, frames, and measures; can refuse replaceState. */
async function installProbe(page: Page) {
	await page.addInitScript(() => {
		const probe: Probe = {
			initialLength: history.length,
			replaces: [],
			hashchanges: 0,
			frames: 0,
			measures: [],
			refuse: false
		};
		window.__pattern = probe;
		const replace = history.replaceState;
		history.replaceState = function (this: History, ...args: Parameters<History['replaceState']>) {
			if (probe.refuse) throw new DOMException('Too many calls', 'SecurityError');
			probe.replaces.push({ url: String(args[2] ?? ''), at: performance.now() });
			return replace.apply(this, args);
		};
		addEventListener('hashchange', () => (probe.hashchanges += 1));
		const measure = performance.measure.bind(performance);
		performance.measure = ((name: string, ...rest: unknown[]) => {
			if (name.startsWith('falette:')) probe.measures.push({ name, frame: probe.frames });
			return (measure as (...args: unknown[]) => PerformanceMeasure)(name, ...rest);
		}) as typeof performance.measure;
		const tick = () => {
			probe.frames += 1;
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	});
}

const probeOf = (page: Page) => page.evaluate(() => window.__pattern);
const designWrites = (probe: Probe) => probe.replaces.filter(({ url }) => /[#&]x=/.test(url));

const frames = (page: Page, count = 2) =>
	page.evaluate(
		(count) =>
			new Promise<void>((resolve) => {
				const step = (left: number) =>
					left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
				step(count);
			}),
		count
	);

async function hashParams(page: Page): Promise<Record<string, string>> {
	const hash = await page.evaluate(() => location.hash);
	return Object.fromEntries(new URLSearchParams(hash.slice(1)));
}

/** Opens Create on the example design and waits until the panel shows its four tiles. */
async function openCreate(page: Page, lang: 'en' | 'id' = 'en', hash = HASH) {
	await page.goto(`/${lang}/create/#${hash}`);
	await expect(page.locator(`${PREVIEW} figure img`)).toHaveCount(2);
	await expect.poll(async () => 'x' in (await hashParams(page))).toBe(true);
}

const tiles = (page: Page) =>
	page.getByRole('radiogroup', { name: en.create.section.pattern }).getByRole('radio');

const tileSources = (page: Page) =>
	tiles(page).evaluateAll((buttons) =>
		buttons.map((button) => button.querySelector('img')?.getAttribute('src') ?? null)
	);

/**
 * What each tile should show: render() of that pattern at its defaults (answer 18 a), on the one
 * 3:4 canvas of every tile shape.
 */
const expectedTiles = (variant: Variant, design = DESIGN) =>
	PATTERNS.map((pattern) =>
		renderThumbnail({ design, pattern, params: tileParams(pattern), variant })
	);

/**
 * Width over height of each tile picture as shown, and how the 3:4 picture fills it: cover, from
 * the bottom (FaL, after the report).
 */
const tilePictures = (page: Page) =>
	tiles(page).evaluateAll((buttons) =>
		buttons.map((button) => {
			const img = button.querySelector('img')!;
			const box = img.getBoundingClientRect();
			const style = getComputedStyle(img);
			return {
				ratio: Math.round((box.width / box.height) * 100) / 100,
				fit: style.objectFit,
				position: style.objectPosition,
				natural: `${img.getAttribute('width')}x${img.getAttribute('height')}`
			};
		})
	);

/** Checks the four tile pictures show the bottom of the 3:4 picture at the given shape. */
async function expectTileShape(page: Page, ratio: number) {
	const pictures = await tilePictures(page);
	expect(pictures).toHaveLength(4);
	for (const picture of pictures) {
		expect(picture.ratio).toBeCloseTo(ratio, 1);
		expect(picture.fit).toBe('cover');
		expect(picture.position).toBe('50% 100%');
		expect(picture.natural).toBe(`${THUMBNAIL_SIZE.width}x${THUMBNAIL_SIZE.height}`);
	}
}

const slider = (page: Page, name: string) => page.getByRole('slider', { name });

const box = async (page: Page, selector: string) =>
	(await page.locator(selector).first().boundingBox())!;

test.describe('desktop panel 1440 × 900 (PAT-01 to PAT-03, answer 4)', () => {
	test.use({ viewport: { width: 1440, height: 900 } });

	for (const scheme of ['light', 'dark'] as const) {
		test(`${scheme}: four 4:3 tiles, render() of each pattern in the ${scheme} variant`, async ({
			page
		}) => {
			await page.emulateMedia({ colorScheme: scheme });
			await openCreate(page);
			await expect(tiles(page)).toHaveCount(4);
			await expect(tiles(page)).toHaveText(['Arcs', 'Hills', 'Waves', 'Gradient']);
			await expect(tiles(page).first()).toHaveAttribute('aria-checked', 'true');
			await expect.poll(() => tileSources(page)).toEqual(expectedTiles(scheme));
			await expectTileShape(page, 4 / 3);
		});
	}

	test('sliders on two lines, 44 px high, with the value right of the label', async ({ page }) => {
		await openCreate(page);
		const curve = slider(page, en.patternPanel.params.arcs.curve);
		const input = (await curve.boundingBox())!;
		const label = (await page
			.getByText(en.patternPanel.params.arcs.curve, { exact: true })
			.boundingBox())!;
		expect(input.height).toBe(44);
		expect(input.y).toBeGreaterThanOrEqual(label.y + label.height);
		await expect(curve).toHaveAttribute('aria-valuetext', '60%');
	});

	test('the selected tile has a 4 px edge on the selected color, the others 2 px', async ({
		page
	}) => {
		await openCreate(page);
		const styles = await tiles(page).evaluateAll((buttons) =>
			buttons.map((button) => getComputedStyle(button).borderTopWidth)
		);
		expect(styles).toEqual(['4px', '2px', '2px', '2px']);
	});

	test('the pattern names sit in the middle of their tiles, like the board', async ({ page }) => {
		await openCreate(page);
		const aligned = await tiles(page).evaluateAll((buttons) =>
			buttons.map((button) => getComputedStyle(button.querySelector('.name')!).textAlign)
		);
		expect(aligned).toEqual(['center', 'center', 'center', 'center']);
	});

	test('the summaries next to the row titles are not bold', async ({ page }) => {
		await openCreate(page);
		const weights = await page
			.locator('aside h2 button .summary')
			.evaluateAll((spans) => spans.map((span) => getComputedStyle(span).fontWeight));
		expect(weights).toEqual(['400', '400', '400', '400', '400']);
	});

	test('a new tile shape shows another part of the same pictures, without a render', async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page);
		await expect.poll(() => tileSources(page)).toEqual(expectedTiles('light'));
		await frames(page, 3);
		const count = async () =>
			(await probeOf(page)).measures.filter(({ name }) => name === 'falette:thumbnails').length;
		const before = await count();
		await page.setViewportSize({ width: 1280, height: 720 });
		await expect.poll(async () => (await tilePictures(page))[0].ratio).toBeCloseTo(2, 1);
		await frames(page, 4);
		expect(await count()).toBe(before);
		expect(await tileSources(page)).toEqual(expectedTiles('light'));
	});

	test('the Pattern card picture is not rendered on desktop', async ({ page }) => {
		await installProbe(page);
		await openCreate(page);
		await frames(page, 4);
		await expect(page.locator('[data-card="pattern"] img')).toHaveCount(0);
	});
});

test.describe('short desktop 1280 × 720 (B6, answer 6)', () => {
	test.use({ viewport: { width: 1280, height: 720 } });

	test('2:1 tiles and one-line sliders: label, 32 px slider, value on the right', async ({
		page
	}) => {
		await openCreate(page);
		await expect.poll(() => tileSources(page)).toEqual(expectedTiles('light'));
		await expectTileShape(page, 2);
		const curve = slider(page, en.patternPanel.params.arcs.curve);
		const input = (await curve.boundingBox())!;
		const label = (await page
			.getByText(en.patternPanel.params.arcs.curve, { exact: true })
			.boundingBox())!;
		const value = (await page.getByText('60%', { exact: true }).boundingBox())!;
		expect(input.height).toBe(32);
		expect(label.width).toBeLessThanOrEqual(104);
		expect(input.x).toBeGreaterThan(label.x + label.width);
		expect(value.x).toBeGreaterThan(input.x + input.width);
		expect(Math.abs(input.y + input.height / 2 - (label.y + label.height / 2))).toBeLessThan(4);
	});
});

test.describe('short desktop on a touch screen (answer 6)', () => {
	test.use({ viewport: { width: 1280, height: 720 }, hasTouch: true });

	test('the slider keeps its 44 px target when the pointer is coarse', async ({ page }) => {
		await openCreate(page);
		expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
		const input = (await slider(page, en.patternPanel.params.arcs.curve).boundingBox())!;
		expect(input.height).toBe(44);
	});
});

test.describe('picking a pattern and changing params (PAT-01, PAT-02, SHR-01)', () => {
	test.use({ viewport: { width: 1440, height: 900 } });

	test('a click on Hills writes the pattern and its default params in one write', async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page);
		const before = designWrites(await probeOf(page)).length;
		await tiles(page).nth(1).click();
		await expect.poll(async () => (await hashParams(page)).p).toBe('hills');
		await frames(page, 2);
		const writes = designWrites(await probeOf(page)).slice(before);
		expect(writes).toHaveLength(1);
		const params = await hashParams(page);
		expect(params.x).toBe('layers:5,height:0.5,softness:0.6');
		await expect(tiles(page).nth(1)).toHaveAttribute('aria-checked', 'true');
		for (const key of ['layers', 'height', 'softness'] as const) {
			await expect(slider(page, en.patternPanel.params.hills[key])).toBeVisible();
		}
		await expect(page.locator('aside h2 button').nth(1)).toContainText('Hills');
	});

	test('keyboard: one Tab stop, arrows and End move focus and select', async ({ page }) => {
		await openCreate(page);
		await tiles(page).first().focus();
		await page.keyboard.press('ArrowRight');
		await expect(tiles(page).nth(1)).toBeFocused();
		await expect(tiles(page).nth(1)).toHaveAttribute('aria-checked', 'true');
		await expect.poll(async () => (await hashParams(page)).p).toBe('hills');
		await page.keyboard.press('End');
		await expect(tiles(page).nth(3)).toBeFocused();
		await expect.poll(async () => (await hashParams(page)).p).toBe('gradient');
		expect(
			await tiles(page).evaluateAll((buttons) => buttons.map((button) => button.tabIndex))
		).toEqual([-1, -1, -1, 0]);
		// Tab leaves the tiles for the first param.
		await page.keyboard.press('Tab');
		await expect(
			page.getByRole('radio', { name: en.patternPanel.options.gradient.type.linear })
		).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect
			.poll(async () => (await hashParams(page)).x)
			.toBe('type:radial,angle:135,spread:0.5');
		await expect(slider(page, en.patternPanel.params.gradient.angle)).toHaveAttribute(
			'aria-valuetext',
			'135°'
		);
	});

	test('an arrow on Curve gives 0.65, read as "65%", in the hash and the preview', async ({
		page
	}) => {
		await openCreate(page);
		const curve = slider(page, en.patternPanel.params.arcs.curve);
		await curve.focus();
		await page.keyboard.press('ArrowRight');
		await expect(curve).toHaveAttribute('aria-valuetext', '65%');
		await expect.poll(async () => (await hashParams(page)).x).toBe('layers:5,curve:0.65,focus:0.5');
		await expect(curve).toBeFocused();
	});

	test('Indonesian labels on /id/create/', async ({ page }) => {
		await openCreate(page, 'id');
		for (const key of ['layers', 'curve', 'focus'] as const) {
			await expect(slider(page, id.patternPanel.params.arcs[key])).toBeVisible();
		}
		await expect(
			page.getByRole('radiogroup', { name: id.create.section.pattern }).getByRole('radio')
		).toHaveCount(4);
	});
});

test.describe('thumbnail timing (ENG-07, PAT-03)', () => {
	test.use({ viewport: { width: 1440, height: 900 } });

	test('a param change renders the preview but not the tiles', async ({ page }) => {
		await installProbe(page);
		await openCreate(page);
		await expect.poll(() => tileSources(page)).toEqual(expectedTiles('light'));
		await frames(page, 3);
		const count = (probe: Probe) =>
			probe.measures.filter(({ name }) => name === 'falette:thumbnails').length;
		const before = await probeOf(page);
		await slider(page, en.patternPanel.params.arcs.curve).focus();
		await page.keyboard.press('ArrowRight');
		await frames(page, 6);
		const after = await probeOf(page);
		expect(count(after)).toBe(count(before));
		expect(after.measures.filter(({ name }) => name === 'falette:render').length).toBeGreaterThan(
			before.measures.filter(({ name }) => name === 'falette:render').length
		);
	});

	test('on Shuffle the tiles render after the preview, never in the same frame', async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page);
		await frames(page, 3);
		const before = (await probeOf(page)).measures.length;
		const sources = await tileSources(page);
		await page.getByRole('button', { name: /shuffle/i }).click();
		await expect.poll(async () => (await tileSources(page))[0]).not.toBe(sources[0]);
		const measures = (await probeOf(page)).measures.slice(before);
		const render = measures.find(({ name }) => name === 'falette:render')!;
		const thumbs = measures.filter(({ name }) => name === 'falette:thumbnails');
		expect(thumbs).toHaveLength(1);
		// The change is in frame N, the preview in N + 1, the tiles in N + 2 (plan, ENG-07).
		expect(thumbs[0].frame - render.frame).toBeGreaterThanOrEqual(1);
		const seed = (await hashParams(page)).s;
		expect(await tileSources(page)).toEqual(expectedTiles('light', { ...DESIGN, seed }));
	});

	test('a drag renders the preview at most once per frame', async ({ page }) => {
		await installProbe(page);
		await openCreate(page);
		await frames(page, 2);
		const before = await probeOf(page);
		const input = await box(page, 'input[type="range"]');
		await page.mouse.move(input.x + 4, input.y + input.height / 2);
		await page.mouse.down();
		for (let step = 1; step <= 30; step++) {
			await page.mouse.move(input.x + (input.width * step) / 30, input.y + input.height / 2);
		}
		await page.mouse.up();
		await frames(page, 2);
		const after = await probeOf(page);
		const renders = after.measures
			.slice(before.measures.length)
			.filter(({ name }) => name === 'falette:render');
		expect(renders.length).toBeLessThanOrEqual(after.frames - before.frames);
		expect(new Set(renders.map(({ frame }) => frame)).size).toBe(renders.length);
	});
});

test.describe('hash writes while dragging (SHR-01, T3, answer 3)', () => {
	test.use({ viewport: { width: 1440, height: 900 } });

	test(`a drag of T ms calls replaceState at most ⌊T / ${INTERVAL}⌋ + 1 times, and the last value lands`, async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page);
		await page.waitForTimeout(INTERVAL);
		const before = await probeOf(page);
		const scrollBefore = await page.evaluate(() => window.scrollY);
		const curve = slider(page, en.patternPanel.params.arcs.curve);
		const input = (await curve.boundingBox())!;
		const y = input.y + input.height / 2;
		await page.mouse.move(input.x + 2, y);
		// T runs from the first input to INTERVAL after the last one (plan, browser tests).
		const start = await page.evaluate(() => performance.now());
		await page.mouse.down();
		// About 2 s of steady movement across the slider and back.
		for (let step = 0; step <= 120; step++) {
			const share = step <= 60 ? step / 60 : (120 - step) / 60;
			await page.mouse.move(input.x + 2 + share * (input.width - 4), y);
			await page.waitForTimeout(16);
		}
		await page.mouse.move(input.x + input.width * 0.75, y);
		await page.mouse.up();
		const lastInput = await page.evaluate(() => performance.now());
		const last = await curve.getAttribute('aria-valuetext');
		await page.waitForTimeout(INTERVAL + 100);
		const after = await probeOf(page);
		const writes = designWrites(after).slice(designWrites(before).length);
		const drag = lastInput + INTERVAL - start;
		expect(writes.length).toBeLessThanOrEqual(Math.floor(drag / INTERVAL) + 1);
		expect(writes[writes.length - 1].at).toBeLessThanOrEqual(lastInput + INTERVAL + 50);
		expect(writes.length).toBeGreaterThan(1);
		expect(after.hashchanges).toBe(before.hashchanges);
		expect(await page.evaluate(() => history.length)).toBe(after.initialLength);
		expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
		await expect(curve).toBeFocused();
		const percent = Number(last!.replace('%', '')) / 100;
		expect((await hashParams(page)).x).toBe(`layers:5,curve:${percent},focus:0.5`);
	});

	test('a refused replaceState raises no error, and the next write carries the latest design', async ({
		page
	}) => {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		await installProbe(page);
		await openCreate(page);
		await page.waitForTimeout(INTERVAL);
		const curve = slider(page, en.patternPanel.params.arcs.curve);
		await curve.focus();
		await page.evaluate(() => (window.__pattern.refuse = true));
		await page.keyboard.press('ArrowRight');
		await expect(curve).toHaveAttribute('aria-valuetext', '65%');
		await page.waitForTimeout(INTERVAL + 100);
		expect((await hashParams(page)).x).toBe('layers:5,curve:0.6,focus:0.5');
		// The bar it could not change still counts as Create's: a hashchange keeps the design.
		await page.evaluate(() => dispatchEvent(new HashChangeEvent('hashchange')));
		await frames(page, 2);
		await expect(curve).toHaveAttribute('aria-valuetext', '65%');
		// The next live step carries the latest design.
		await page.evaluate(() => (window.__pattern.refuse = false));
		await page.keyboard.press('ArrowRight');
		await expect.poll(async () => (await hashParams(page)).x).toBe('layers:5,curve:0.7,focus:0.5');
		expect(errors).toEqual([]);
	});

	// A reload cannot be covered: Chromium reloads the URL the entry had when the reload was asked
	// for, before pagehide, beforeunload, or visibilitychange run (reported in laporan.md).
	test('leaving the page right after a drag keeps the last value for Back (pagehide)', async ({
		page
	}) => {
		await openCreate(page);
		await page.waitForTimeout(INTERVAL);
		const curve = slider(page, en.patternPanel.params.arcs.curve);
		await curve.focus();
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('ArrowRight');
		await expect(curve).toHaveAttribute('aria-valuetext', '75%');
		expect((await hashParams(page)).x).not.toContain('curve:0.75');
		await page.goto('/404.html');
		await page.goBack();
		// The URL itself, so a page restored from the back-forward cache cannot pass by its memory.
		expect((await hashParams(page)).x).toBe('layers:5,curve:0.75,focus:0.5');
		await expect(page.locator(`${PREVIEW} figure img`)).toHaveCount(2);
		await expect(slider(page, en.patternPanel.params.arcs.curve)).toHaveAttribute(
			'aria-valuetext',
			'75%'
		);
	});
});

test.describe('the sheet below 1024 px (PRD 8.1, answer 4)', () => {
	for (const [width, height, aspect, ratio] of [
		[390, 844, '1:1', 1],
		[360, 640, '1:1', 1],
		[800, 1024, '16:10', 1.6]
	] as const) {
		test(`${width} × ${height}: the Pattern card opens ${aspect} tiles, every control reachable inside the sheet`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page);
			await page.locator('[data-card="pattern"]').click();
			const sheet = page.locator('dialog[aria-labelledby="sheet-title"]');
			await expect(tiles(page)).toHaveCount(4);
			await expect.poll(() => tileSources(page)).toEqual(expectedTiles('light'));
			await expectTileShape(page, ratio);
			const content = (await sheet.locator('.content').boundingBox())!;
			for (const control of await sheet.locator('[role="radio"], input[type="range"]').all()) {
				await control.scrollIntoViewIfNeeded();
				const rect = (await control.boundingBox())!;
				expect(rect.x).toBeGreaterThanOrEqual(content.x);
				expect(rect.x + rect.width).toBeLessThanOrEqual(content.x + content.width + 0.5);
				expect(rect.y).toBeGreaterThanOrEqual(content.y - 0.5);
				expect(rect.y + rect.height).toBeLessThanOrEqual(content.y + content.height + 0.5);
			}
			await page.keyboard.press('Escape');
			await expect(page.locator('[data-card="pattern"]')).toBeFocused();
		});
	}

	test('390 × 844: the card shows the bottom of render() of the selected pattern with its params', async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		const hash = HASH.replace('curve:0.6', 'curve:0.9');
		await openCreate(page, 'en', hash);
		const card = page.locator('[data-card="pattern"] img');
		const expected = (design: CompleteDesign, pattern: PatternModule) =>
			renderThumbnail({
				design,
				pattern,
				params: design.params,
				variant: 'light'
			});
		const design = { ...DESIGN, params: { layers: 5, curve: 0.9, focus: 0.5 } };
		await expect(card).toHaveAttribute('src', expected(design, arcs));
		expect(
			await card.evaluate((img) => {
				const style = getComputedStyle(img);
				return `${style.objectFit} ${style.objectPosition}`;
			})
		).toBe('cover 50% 100%');
		await page.locator('[data-card="pattern"]').click();
		await tiles(page).nth(2).click();
		await page.keyboard.press('Escape');
		await expect(card).toHaveAttribute(
			'src',
			expected({ ...DESIGN, pattern: 'waves', params: tileParams(waves) }, waves)
		);
	});
});

test.describe('accessibility (NFR Aksesibilitas)', () => {
	test('forced colors: the selected tile and option get a Highlight outline', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.emulateMedia({ forcedColors: 'active' });
		await openCreate(
			page,
			'en',
			HASH.replace('p=arcs', 'p=gradient').replace(/x=.*$/, 'x=type:linear,angle:135,spread:0.5')
		);
		for (const radio of [
			tiles(page).nth(3),
			page.getByRole('radio', { name: en.patternPanel.options.gradient.type.linear })
		]) {
			const outline = await radio.evaluate((element) => {
				const style = getComputedStyle(element);
				return `${style.outlineStyle} ${style.outlineWidth}`;
			});
			expect(outline).toBe('solid 3px');
		}
	});

	for (const scheme of ['light', 'dark'] as const) {
		for (const [width, height] of [
			[1440, 900],
			[390, 844]
		] as const) {
			test(`axe finds nothing in the Pattern panel at ${width} px, ${scheme}`, async ({ page }) => {
				await page.setViewportSize({ width, height });
				await page.emulateMedia({ colorScheme: scheme });
				await openCreate(page);
				if (width < 1024) await page.locator('[data-card="pattern"]').click();
				await expect(tiles(page)).toHaveCount(4);
				const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
				expect(violations).toEqual([]);
			});
		}
	}

	for (const width of [360, 390, 800, 1280, 2560]) {
		test(`at ${width} px the panel fits: no sideways scroll, tiles in one row of four`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await openCreate(page);
			if (width < 1024) await page.locator('[data-card="pattern"]').click();
			await expect(tiles(page)).toHaveCount(4);
			const scrolls = await page.evaluate(
				() => document.scrollingElement!.scrollWidth > document.scrollingElement!.clientWidth
			);
			expect(scrolls).toBe(false);
			const tops = await tiles(page).evaluateAll((buttons) =>
				buttons.map((button) => Math.round(button.getBoundingClientRect().top))
			);
			expect(new Set(tops).size).toBe(1);
		});
	}
});
