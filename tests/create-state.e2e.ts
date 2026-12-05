import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import en from '../src/lib/i18n/en.json' with { type: 'json' };
import { render } from '../src/lib/engine/render';
import type { PatternModule } from '../src/lib/engine/types';
import arcs from '../src/lib/patterns/arcs';
import gradient from '../src/lib/patterns/gradient';
import hills from '../src/lib/patterns/hills';
import waves from '../src/lib/patterns/waves';
import type { Design } from '../src/lib/share/link';
import { designConfig } from './fixtures/design-config';
import { allPresets } from './fixtures/presets';
import { expect, test } from './helpers/site';

// Browser tests of Create (SHR-01, SHR-03, DEV-03, DEV-05, MODE-01, ENG-07, T2, T3, PRD Appendix B),
// written from docs/laporan/fase-1b/03-desain-hash-preview/rencana.md and the PRD.

const PREVIEW = 'section[aria-label="Preview"]';
const SENJA = '81b29a.f2cc8f.e07a5f.3d405b';
const ARCS_DEFAULTS = 'layers:5,curve:0.6,focus:0.5';
const EXAMPLE_HASH = `v=1&p=arcs&s=42&pal=e07a5f.3d405b.81b29a&bg=f4efe6&m=pair&d=ios-63&x=${ARCS_DEFAULTS}`;
const EXAMPLE: Design = {
	pattern: 'arcs',
	seed: '42',
	palette: ['e07a5f', '3d405b', '81b29a'],
	background: 'f4efe6',
	mode: 'pair',
	device: { preset: 'ios-63' },
	params: { layers: 5, curve: 0.6, focus: 0.5 }
};

// Texts of PRD Appendix B.
const NOTICE_TEXT = {
	en: {
		unknownPattern: "The pattern in this link isn't available, so Arcs is shown instead.",
		version:
			'This link was made with a different version of Falette, so the result may look slightly different.',
		close: 'Close'
	},
	id: {
		unknownPattern: 'Pola di link ini tidak tersedia, jadi Arcs yang ditampilkan.',
		version: 'Link ini dibuat dengan versi Falette lain, jadi hasilnya bisa sedikit berbeda.',
		close: 'Tutup'
	}
};

const PATTERNS: Record<string, PatternModule> = { arcs, hills, waves, gradient };

/** Constants of the stage layout, from the plan (Preview) and docs/design-system/implementation.md. */
const FRAME = 12; // 2 × (4 px line + 2 px gap)
const SHADOW = 8;
const GAP = 48;
const CAPTION_SIDE = 56;
const CAPTION_STACKED = 132;

// Ways to see what Create wrote and what the wrapped history.replaceState saw (T3).
interface Snapshot {
	scrollY: number;
	active: string;
	length: number;
	renders: number;
}

interface ReplaceCall {
	firstArgIsNull: boolean;
	url: string;
	before: Snapshot;
	after?: Snapshot;
	later?: Snapshot;
}

interface Probe {
	initialLength: number;
	replaceCalls: ReplaceCall[];
	hashchanges: number;
	frames: number;
}

declare global {
	interface Window {
		__probe: Probe;
	}
}

/** Records every history.replaceState call, hashchange event, and animation frame of the page. */
async function installProbe(page: Page) {
	await page.addInitScript(() => {
		const probe: Probe = {
			initialLength: history.length,
			replaceCalls: [],
			hashchanges: 0,
			frames: 0
		};
		window.__probe = probe;
		const describeElement = (element: Element | null) => {
			if (element === null) return 'none';
			const marked = element.getAttribute('data-probe');
			if (marked !== null) return marked;
			return element.tagName.toLowerCase() + (element.id ? `#${element.id}` : '');
		};
		const snapshot = (): Snapshot => ({
			scrollY: window.scrollY,
			active: describeElement(document.activeElement),
			length: history.length,
			renders: performance.getEntriesByName('falette:render').length
		});
		const original = history.replaceState;
		history.replaceState = function (this: History, ...args: Parameters<History['replaceState']>) {
			const call: ReplaceCall = {
				firstArgIsNull: args[0] === null,
				url: String(args[2] ?? ''),
				before: snapshot()
			};
			probe.replaceCalls.push(call);
			const result = original.apply(this, args);
			call.after = snapshot();
			requestAnimationFrame(() =>
				requestAnimationFrame(() => {
					call.later = snapshot();
				})
			);
			return result;
		};
		addEventListener('hashchange', () => {
			probe.hashchanges += 1;
		});
		const tick = () => {
			probe.frames += 1;
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	});
}

const probeOf = (page: Page) => page.evaluate(() => window.__probe);

/** The writes of a design to the address bar: they carry every key, so they end in `x=`. */
const createWrites = (calls: ReplaceCall[]) => calls.filter(({ url }) => /[#&]x=/.test(url));

/** Resolves after the browser painted `count` more frames. */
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

const renderCount = (page: Page) =>
	page.evaluate(() => performance.getEntriesByName('falette:render').length);

async function hashParams(page: Page): Promise<Record<string, string>> {
	const hash = await page.evaluate(() => location.hash);
	return Object.fromEntries(new URLSearchParams(hash.slice(1)));
}

/** A hash as Create writes it: engine version 1, every key, one way of giving the size. */
function isWritten(params: Record<string, string>) {
	const keys = ['v', 'p', 's', 'pal', 'bg', 'm', 'x'];
	return (
		params.v === '1' &&
		keys.every((key) => key in params) &&
		('d' in params || ('w' in params && 'h' in params))
	);
}

/** Opens Create and waits until both wallpapers show and the hash holds the whole design. */
async function openCreate(page: Page, path: string, hash = '') {
	await page.goto(hash === '' ? path : `${path}#${hash}`);
	await expect(page.locator(`${PREVIEW} figure`)).toHaveCount(2);
	await expect.poll(async () => isWritten(await hashParams(page))).toBe(true);
	await frames(page, 2);
}

interface Shown {
	caption: string;
	alt: string;
	svg: string;
	src: string;
}

/** The two tiles of the preview: caption, alt text, and the SVG inside the data URI. */
const shown = (page: Page): Promise<Shown[]> =>
	page.locator(`${PREVIEW} figure`).evaluateAll((figures) =>
		figures.map((figure) => {
			const img = figure.querySelector('img')!;
			const src = img.src;
			const comma = src.indexOf(',');
			const header = src.slice(0, comma);
			const body = src.slice(comma + 1);
			return {
				caption: figure.querySelector('figcaption')?.textContent?.trim() ?? '',
				alt: img.alt,
				svg: header.includes(';base64') ? atob(body) : decodeURIComponent(body),
				src
			};
		})
	);

/** What `render()` gives for a design, light and dark. */
function expectedSvgs(design: Design, pattern: PatternModule) {
	return {
		light: render(designConfig(design, 'light'), pattern),
		dark: render(designConfig(design, 'dark'), pattern)
	};
}

interface Rect {
	left: number;
	top: number;
	right: number;
	width: number;
	height: number;
}

const imageRects = (page: Page): Promise<Rect[]> =>
	page.locator(`${PREVIEW} img`).evaluateAll((images) =>
		images.map((image) => {
			const { left, top, right, width, height } = image.getBoundingClientRect();
			return { left, top, right, width, height };
		})
	);

/** Content box of the stage, which the container units of the layout formula refer to. */
const stageBox = (page: Page) =>
	page
		.locator(`${PREVIEW} > *`)
		.first()
		.evaluate((stage) => {
			const style = getComputedStyle(stage);
			const box = stage.getBoundingClientRect();
			const sides = (a: string, b: string) =>
				parseFloat(style.getPropertyValue(`padding-${a}`)) +
				parseFloat(style.getPropertyValue(`padding-${b}`)) +
				parseFloat(style.getPropertyValue(`border-${a}-width`)) +
				parseFloat(style.getPropertyValue(`border-${b}-width`));
			return {
				width: box.width - sides('left', 'right'),
				height: box.height - sides('top', 'bottom'),
				outerHeight: box.height
			};
		});

/**
 * Height the stage should have: all the page leaves it, with no page scroll (PRD 8.1). On desktop
 * that is the screen under the navbar less the 24 px and 32 px padding of <main>; below 1024 px it
 * is the room between the navbar and the cards. Also reports whether the page scrolls.
 */
const remainingHeight = (page: Page) =>
	page.evaluate(() => {
		const navbar = document.querySelector('nav')!.getBoundingClientRect();
		const aside = document.querySelector('main aside')!.getBoundingClientRect();
		const root = document.scrollingElement!;
		return {
			expected:
				innerWidth >= 1024 ? innerHeight - navbar.bottom - 24 - 32 : aside.top - navbar.bottom,
			scrolls: root.scrollHeight > root.clientHeight
		};
	});

type Arrangement = 'side' | 'stacked';

/** Width of one image from the formulas in docs/design-system/implementation.md, frames subtracted. */
function predictedWidth(
	arrangement: Arrangement,
	box: { width: number; height: number },
	ratio: number
) {
	const width =
		arrangement === 'side'
			? Math.min(
					(box.width - GAP - SHADOW) / 2 - FRAME,
					(box.height - CAPTION_SIDE - SHADOW - FRAME) * ratio
				)
			: Math.min(
					box.width - SHADOW - FRAME,
					((box.height - CAPTION_STACKED - SHADOW - 2 * FRAME) / 2) * ratio
				);
	return Math.max(0, width);
}

/** Which arrangement the tiles are in, from where the two images sit. */
function arrangementOf([light, dark]: Rect[]): Arrangement {
	const sameRow = Math.abs(light.top - dark.top) <= 1;
	const sameColumn = Math.abs(light.left - dark.left) <= 1;
	expect(sameRow !== sameColumn, 'the tiles share exactly one axis').toBe(true);
	if (sameRow) expect(dark.left, 'Light is first, on the left').toBeGreaterThan(light.left);
	else expect(dark.top, 'Light is first, on top').toBeGreaterThan(light.top);
	return sameRow ? 'side' : 'stacked';
}

/** The arrangement with the larger images (MODE-03); a tie goes by orientation. */
function choose(box: { width: number; height: number }, ratio: number): Arrangement | 'tie' {
	const side = predictedWidth('side', box, ratio);
	const stacked = predictedWidth('stacked', box, ratio);
	if (Math.abs(side - stacked) < 4) return 'tie';
	return side > stacked ? 'side' : 'stacked';
}

async function clickInsertedLink(page: Page, href: string, withHash = false) {
	await page.evaluate(
		({ href, withHash }) => {
			const link = document.createElement('a');
			link.href = href + (withHash ? location.hash : '');
			document.body.append(link);
			link.click();
		},
		{ href, withHash }
	);
}

/**
 * Makes the page taller than the window, so scrolling is possible. Scroll anchoring is turned off:
 * a design with another size moves the tiles, and the browser would then scroll by itself, which
 * is not what these tests look for (the scroll caused by Create's own hash write).
 */
const makeScrollable = (page: Page) =>
	page.evaluate(() => {
		const spacer = document.createElement('div');
		spacer.style.height = '4000px';
		document.body.append(spacer);
		document.documentElement.style.setProperty('overflow-anchor', 'none');
	});

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('first load without a hash (SHR-01, Appendix B)', () => {
	// Chromium reports the viewport as its screen, Firefox reports a screen of its own (1366 × 768).
	test.use({ screen: { width: 1280, height: 720 } });

	test('writes every key with the starting values and adds no history entry', async ({ page }) => {
		await installProbe(page);
		await openCreate(page, '/en/create/');
		const params = await hashParams(page);
		const hash = await page.evaluate(() => location.hash);
		expect([...new URLSearchParams(hash.slice(1)).keys()].sort()).toEqual(
			['bg', 'h', 'm', 'p', 's', 'pal', 'v', 'w', 'x'].sort()
		);
		expect(params).toMatchObject({
			v: '1',
			p: 'arcs',
			pal: SENJA,
			bg: 'auto',
			m: 'pair',
			x: ARCS_DEFAULTS
		});
		expect(params.s).toMatch(/^[1-9]\d{0,4}$/);
		// The screen set above is 1280 × 720 at device pixel ratio 1: no preset is that size.
		expect(params).toMatchObject({ w: '1280', h: '720' });
		const { initialLength } = await probeOf(page);
		expect(await page.evaluate(() => history.length)).toBe(initialLength);
	});

	test('a new random seed on every visit', async ({ page }) => {
		const seeds = new Set<string>();
		for (let visit = 0; visit < 3; visit++) {
			await openCreate(page, '/en/create/');
			seeds.add((await hashParams(page)).s);
			await page.goto('about:blank');
		}
		expect(seeds.size).toBeGreaterThan(1);
	});

	test('reloading keeps the seed and renders the same SVG', async ({ page }) => {
		await openCreate(page, '/en/create/');
		const before = await shown(page);
		const hash = await page.evaluate(() => location.hash);
		await page.reload();
		await expect(page.locator(`${PREVIEW} figure`)).toHaveCount(2);
		expect(await page.evaluate(() => location.hash)).toBe(hash);
		const after = await shown(page);
		expect(after.map(({ svg }) => svg)).toEqual(before.map(({ svg }) => svg));
	});

	test('renders once after loading, and times the render as falette:render (ENG-07)', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const entries = await page.evaluate(() =>
			performance
				.getEntriesByName('falette:render')
				.map(({ entryType, duration }) => ({ entryType, duration }))
		);
		expect(entries).toHaveLength(1);
		expect(entries[0].entryType).toBe('measure');
		expect(entries[0].duration).toBeGreaterThanOrEqual(0);
		test.info().annotations.push({
			type: 'render-ms',
			description: entries[0].duration.toFixed(1)
		});
	});
});

test.describe('what the preview shows (MODE-01, T2, ENG-03)', () => {
	test('both SVGs equal render() for the same configuration', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const expected = expectedSvgs(EXAMPLE, arcs);
		const tiles = await shown(page);
		expect(tiles.map(({ caption }) => caption)).toEqual(['Light', 'Dark']);
		expect(tiles[0].svg).toBe(expected.light);
		expect(tiles[1].svg).toBe(expected.dark);
		expect(await page.evaluate(() => location.hash)).toBe(`#${EXAMPLE_HASH}`);
	});

	test('light and dark come from the same seed and composition, only the colors differ', async ({
		page
	}) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const [light, dark] = await shown(page);
		const masked = (svg: string) => svg.replace(/#[0-9a-fA-F]{6}\b/g, '#------');
		expect(light.svg).not.toBe(dark.svg);
		expect(masked(light.svg)).toBe(masked(dark.svg));
	});

	test('the SVG has no style attribute or element (ENG-01, T2)', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		for (const { svg } of await shown(page)) {
			expect(svg).not.toMatch(/\sstyle=/);
			expect(svg).not.toContain('<style');
		}
	});

	// Starting values of each pattern, from the pattern catalog (docs/falette-100-pattern.md).
	const catalog: Record<string, { x: string; params: Design['params'] }> = {
		arcs: { x: ARCS_DEFAULTS, params: { layers: 5, curve: 0.6, focus: 0.5 } },
		hills: {
			x: 'layers:5,height:0.5,softness:0.6',
			params: { layers: 5, height: 0.5, softness: 0.6 }
		},
		waves: {
			x: 'layers:6,amplitude:0.4,frequency:2',
			params: { layers: 6, amplitude: 0.4, frequency: 2 }
		},
		gradient: {
			x: 'type:linear,angle:135,spread:0.5',
			params: { type: 'linear', angle: 135, spread: 0.5 }
		}
	};

	for (const [id, pattern] of Object.entries(PATTERNS)) {
		test(`${id}: loads from the hash and renders like the engine`, async ({ page }) => {
			const hash = `v=1&p=${id}&s=77&pal=e07a5f.3d405b.81b29a&bg=auto&m=pair&d=ios-63&x=${catalog[id].x}`;
			await openCreate(page, '/en/create/', hash);
			const design: Design = {
				...EXAMPLE,
				pattern: id,
				seed: '77',
				background: 'auto',
				params: catalog[id].params
			};
			const tiles = await shown(page);
			const expected = expectedSvgs(design, pattern);
			expect(tiles[0].svg).toBe(expected.light);
			expect(tiles[1].svg).toBe(expected.dark);
			expect(await page.evaluate(() => location.hash)).toBe(`#${hash}`);
		});
	}

	test('the alt text names the pattern and the version, in English', async ({ page }) => {
		await openCreate(page, '/en/create/', 'p=hills&s=1');
		const tiles = await shown(page);
		expect(tiles.map(({ alt }) => alt)).toEqual([
			'Hills wallpaper, light version',
			'Hills wallpaper, dark version'
		]);
	});

	test('palettes of 1, 2, and 5 colors and a manual background render like the engine', async ({
		page
	}) => {
		const palettes = [
			['78b2cb'],
			['282b79', 'e98a35'],
			['b2765b', '854e3a', '6a4129', '572f29', '382823']
		];
		for (const [index, palette] of palettes.entries()) {
			const background = index === 1 ? 'ddd9fe' : 'auto';
			const design: Design = { ...EXAMPLE, seed: String(10 + index), palette, background };
			const hash = `v=1&p=arcs&s=${design.seed}&pal=${palette.join('.')}&bg=${background}&m=pair&d=ios-63&x=${ARCS_DEFAULTS}`;
			await openCreate(page, '/en/create/', hash);
			const expected = expectedSvgs(design, arcs);
			const tiles = await shown(page);
			expect(tiles[0].svg, hash).toBe(expected.light);
			expect(tiles[1].svg, hash).toBe(expected.dark);
			expect(await page.evaluate(() => location.hash)).toBe(`#${hash}`);
		}
	});

	test('there is no "Detected" label yet (DEV-03 is the logic only)', async ({ page }) => {
		await openCreate(page, '/en/create/');
		await expect(page.locator('body')).not.toContainText(/Detected|Terdeteksi/);
	});

	for (const lang of ['en', 'id']) {
		test(`/${lang}/create/ loads without script errors or console errors`, async ({ page }) => {
			const problems: string[] = [];
			page.on('pageerror', (error) => problems.push(error.message));
			page.on('console', (message) => {
				if (message.type() === 'error') problems.push(message.text());
			});
			await openCreate(page, `/${lang}/create/`, 'v=2&p=tidak-ada&s=42');
			await openCreate(page, `/${lang}/create/`);
			expect(problems).toEqual([]);
		});
	}

	test('the alt text and captions are Indonesian at /id/create/', async ({ page }) => {
		await openCreate(page, '/id/create/', EXAMPLE_HASH);
		const tiles = await shown(page);
		expect(tiles.map(({ alt }) => alt)).toEqual([
			'Wallpaper Arcs versi terang',
			'Wallpaper Arcs versi gelap'
		]);
		expect(tiles.map(({ caption }) => caption)).toEqual(['Terang', 'Gelap']);
		await expect(page.getByRole('region', { name: 'Preview' })).toBeVisible();
	});

	test('m=light and m=dark still show both variants, and m is written back as it was', async ({
		page
	}) => {
		for (const mode of ['light', 'dark']) {
			await openCreate(page, '/en/create/', EXAMPLE_HASH.replace('m=pair', `m=${mode}`));
			await expect(page.locator(`${PREVIEW} img`)).toHaveCount(2);
			expect((await hashParams(page)).m).toBe(mode);
		}
	});

	test('below 1024 px the view is still side by side (two images)', async ({ page }) => {
		await page.setViewportSize({ width: 800, height: 900 });
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await expect(page.locator(`${PREVIEW} img`)).toHaveCount(2);
		expect((await hashParams(page)).m).toBe('pair');
	});
});

test.describe('page skeleton (plan, Alur muat 1, T2)', () => {
	test.describe('without JavaScript', () => {
		test.use({ javaScriptEnabled: false });

		for (const lang of ['en', 'id']) {
			test(`/${lang}/create/ is an empty frame of its final height, without a style attribute`, async ({
				page,
				request
			}) => {
				await page.goto(`/${lang}/create/`);
				await expect(page.locator('main#main')).toHaveAttribute('tabindex', '-1');
				await expect(page.getByRole('heading', { level: 1 })).toHaveText('Create');
				await expect(page.getByRole('region', { name: 'Preview' })).toBeAttached();
				await expect(page.locator('img')).toHaveCount(0);
				await expect(page.getByRole('alert')).toHaveCount(0);
				const height = await page
					.locator(`${PREVIEW} > *`)
					.first()
					.evaluate((stage) => stage.getBoundingClientRect().height);
				const room = await remainingHeight(page);
				expect(Math.abs(height - room.expected)).toBeLessThanOrEqual(1);
				expect(room.scrolls).toBe(false);
				expect(await (await request.get(`/${lang}/create/`)).text()).not.toMatch(/\sstyle=/);
			});
		}
	});

	test('the loaded page keeps the height of the skeleton', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const { outerHeight } = await stageBox(page);
		const room = await remainingHeight(page);
		expect(Math.abs(outerHeight - room.expected)).toBeLessThanOrEqual(1);
		expect(room.scrolls).toBe(false);
	});

	test('the heading is hidden but stays the first level heading of the page', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const heading = page.getByRole('heading', { level: 1 });
		await expect(heading).toHaveText('Create');
		const box = await heading.boundingBox();
		expect(box === null || (box.width <= 1 && box.height <= 1)).toBe(true);
	});
});

test.describe('link notices (SHR-03, Appendix B)', () => {
	for (const lang of ['en', 'id'] as const) {
		const text = NOTICE_TEXT[lang];

		test(`/${lang}/: an unknown pattern and v=2 share one closable box, without the pattern ID`, async ({
			page
		}) => {
			await installProbe(page);
			await openCreate(
				page,
				`/${lang}/create/`,
				'v=2&p=tidak-ada&s=42&pal=e07a5f.3d405b.81b29a&bg=auto&m=pair&d=ios-63&x=layers:9'
			);
			const notice = page.getByRole('alert');
			await expect(notice).toHaveCount(1);
			await expect(notice).toContainText(text.unknownPattern);
			await expect(notice).toContainText(text.version);
			await expect(notice.getByRole('button')).toHaveCount(1);
			await expect(notice.getByRole('heading')).toHaveCount(0);
			await expect(page.locator('body')).not.toContainText('tidak-ada');
			// Hash is rewritten without either; x belongs to the unknown pattern, so Arcs has its defaults.
			const params = await hashParams(page);
			expect(params).toMatchObject({ v: '1', p: 'arcs', x: ARCS_DEFAULTS });
			expect(await page.evaluate(() => location.hash)).not.toContain('tidak-ada');
			const tiles = await shown(page);
			expect(tiles[0].alt).toContain('Arcs');
		});
	}

	test('closing moves focus to <main>', async ({ page }) => {
		await openCreate(page, '/en/create/', 'v=2&p=arcs&s=42');
		const close = page.getByRole('button', { name: NOTICE_TEXT.en.close });
		await close.click();
		await expect(page.getByRole('alert')).toHaveCount(0);
		await expect(page.locator('main#main')).toBeFocused();
	});

	test('the close button works from the keyboard and is at least 44 × 44 px', async ({ page }) => {
		await openCreate(page, '/en/create/', 'p=tidak-ada');
		const close = page.getByRole('button', { name: NOTICE_TEXT.en.close });
		const box = await close.boundingBox();
		expect(box!.width).toBeGreaterThanOrEqual(44);
		expect(box!.height).toBeGreaterThanOrEqual(44);
		await close.focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('alert')).toHaveCount(0);
		await expect(page.locator('main#main')).toBeFocused();
	});

	for (const lang of ['en', 'id'] as const) {
		test(`/${lang}/: the unknown pattern comes first, then the version, whatever order the link had`, async ({
			page
		}) => {
			await openCreate(page, `/${lang}/create/`, 'v=2&p=tidak-ada&s=42&d=ios-63');
			const paragraphs = await page.getByRole('alert').locator('p').allTextContents();
			expect(paragraphs).toEqual([NOTICE_TEXT[lang].unknownPattern, NOTICE_TEXT[lang].version]);
		});

		test(`/${lang}/: with text at 200% on a 320 px screen the box holds its button and the page does not scroll sideways`, async ({
			page
		}) => {
			await page.setViewportSize({ width: 320, height: 568 });
			await openCreate(page, `/${lang}/create/`, 'v=2&p=tidak-ada&s=42&d=ios-63');
			await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%'));
			await frames(page, 3);
			const fit = await page.evaluate(() => {
				const notice = document.querySelector('[role="alert"]')!.getBoundingClientRect();
				const button = document.querySelector('[role="alert"] button')!.getBoundingClientRect();
				const root = document.scrollingElement!;
				return {
					noticeRight: notice.right,
					noticeBottom: notice.bottom,
					buttonRight: button.right,
					buttonBottom: button.bottom,
					scrollWidth: root.scrollWidth,
					clientWidth: root.clientWidth
				};
			});
			expect(fit.buttonRight).toBeLessThanOrEqual(fit.noticeRight + 0.5);
			expect(fit.buttonBottom).toBeLessThanOrEqual(fit.noticeBottom + 0.5);
			expect(fit.scrollWidth).toBeLessThanOrEqual(fit.clientWidth);
		});
	}

	test('at the normal text size the button stays beside the text on a phone', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await openCreate(page, '/en/create/', 'v=2&p=tidak-ada&s=42&d=ios-63');
		const paragraph = await page.getByRole('alert').locator('p').first().boundingBox();
		const button = await page.getByRole('alert').getByRole('button').boundingBox();
		expect(button!.x).toBeGreaterThanOrEqual(paragraph!.x + paragraph!.width - 1);
	});

	test('after closing from the keyboard the focus ring of <main> sits inside the page', async ({
		page
	}) => {
		await openCreate(page, '/en/create/', 'p=tidak-ada');
		const close = page.getByRole('button', { name: NOTICE_TEXT.en.close });
		await close.focus();
		await page.keyboard.press('Enter');
		const main = page.locator('main#main');
		await expect(main).toBeFocused();
		const ring = await main.evaluate((element) => {
			const style = getComputedStyle(element);
			return {
				visible: element.matches(':focus-visible'),
				offset: style.outlineOffset,
				style: style.outlineStyle
			};
		});
		expect(ring).toEqual({ visible: true, offset: '-2px', style: 'solid' });
	});

	test('the box sits above the preview and does not cover it', async ({ page }) => {
		await openCreate(page, '/en/create/', 'p=tidak-ada');
		const notice = await page.getByRole('alert').boundingBox();
		const preview = await page.getByRole('region', { name: 'Preview' }).boundingBox();
		expect(notice!.y + notice!.height).toBeLessThanOrEqual(preview!.y + 1);
	});

	test('a notice does not come back after reloading the rewritten link', async ({ page }) => {
		await openCreate(page, '/en/create/', 'p=tidak-ada&s=42');
		await expect(page.getByRole('alert')).toHaveCount(1);
		await page.reload();
		await expect(page.locator(`${PREVIEW} figure`)).toHaveCount(2);
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test('#v=2 alone is a design link: starting values and the version notice', async ({ page }) => {
		await openCreate(page, '/en/create/', 'v=2');
		await expect(page.getByRole('alert')).toContainText(NOTICE_TEXT.en.version);
		await expect(page.getByRole('alert')).not.toContainText(NOTICE_TEXT.en.unknownPattern);
		expect(await hashParams(page)).toMatchObject({ v: '1', p: 'arcs', pal: SENJA, bg: 'auto' });
	});

	test('a link without v, with v=1, and with a known pattern shows no notice', async ({ page }) => {
		for (const hash of ['p=hills&s=3', `${EXAMPLE_HASH}`]) {
			await openCreate(page, '/en/create/', hash);
			await expect(page.getByRole('alert')).toHaveCount(0);
		}
	});

	test('a notice for a hash pasted into the same tab', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await expect(page.getByRole('alert')).toHaveCount(0);
		await page.evaluate(() => (location.hash = 'v=2&p=waves&s=5'));
		await expect(page.getByRole('alert')).toContainText(NOTICE_TEXT.en.version);
		await expect.poll(async () => (await hashParams(page)).v).toBe('1');
		expect((await hashParams(page)).p).toBe('waves');
	});
});

test.describe('hash changes while Create is open (SHR-01)', () => {
	// The starting size of a partial link is the screen, so the screen is the same in every browser.
	test.use({ screen: { width: 1280, height: 720 } });

	test('pasting another link loads the new design', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const next =
			'v=1&p=waves&s=7&pal=81b29a.f2cc8f&bg=auto&m=pair&d=desk-uw&x=layers:8,amplitude:0.5,frequency:3';
		await page.evaluate((hash) => (location.hash = hash), next);
		await expect.poll(async () => (await shown(page))[0].alt).toContain('Waves');
		const design: Design = {
			pattern: 'waves',
			seed: '7',
			palette: ['81b29a', 'f2cc8f'],
			background: 'auto',
			mode: 'pair',
			device: { preset: 'desk-uw' },
			params: { layers: 8, amplitude: 0.5, frequency: 3 }
		};
		const expected = expectedSvgs(design, waves);
		const tiles = await shown(page);
		expect(tiles[0].svg).toBe(expected.light);
		expect(tiles[1].svg).toBe(expected.dark);
		await expect.poll(async () => await page.evaluate(() => location.hash)).toBe(`#${next}`);
	});

	test('a partial link is completed with the starting values and written back', async ({
		page
	}) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await page.evaluate(() => (location.hash = 'p=hills&s=9'));
		await expect.poll(async () => (await hashParams(page)).p).toBe('hills');
		await expect.poll(async () => isWritten(await hashParams(page))).toBe(true);
		expect(await hashParams(page)).toMatchObject({
			v: '1',
			s: '9',
			pal: SENJA,
			bg: 'auto',
			m: 'pair',
			w: '1280',
			h: '720',
			x: 'layers:5,height:0.5,softness:0.6'
		});
		const design: Design = {
			pattern: 'hills',
			seed: '9',
			palette: SENJA.split('.'),
			background: 'auto',
			mode: 'pair',
			device: { width: 1280, height: 720 },
			params: { layers: 5, height: 0.5, softness: 0.6 }
		};
		const expected = expectedSvgs(design, hills);
		const tiles = await shown(page);
		expect(tiles[0].svg).toBe(expected.light);
		expect(tiles[1].svg).toBe(expected.dark);
	});

	test('a hash without design keys keeps the design and is replaced by the design hash', async ({
		page
	}) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const before = await shown(page);
		const renders = await renderCount(page);
		for (const anchor of ['faq', 'main']) {
			await page.evaluate((anchor) => (location.hash = anchor), anchor);
			await expect.poll(async () => page.evaluate(() => location.hash)).toBe(`#${EXAMPLE_HASH}`);
			await frames(page, 2);
			expect((await shown(page)).map(({ src }) => src)).toEqual(before.map(({ src }) => src));
			expect(await renderCount(page)).toBe(renders);
		}
	});

	test('a hash with only unknown keys also keeps the design', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await page.evaluate(() => (location.hash = 'foo=bar&o=landscape'));
		await expect.poll(async () => page.evaluate(() => location.hash)).toBe(`#${EXAMPLE_HASH}`);
	});

	test('many changes inside one frame render once (ENG-07)', async ({ page }) => {
		await installProbe(page);
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const rendersBefore = await renderCount(page);
		const burst = (seed: number) =>
			`v=1&p=arcs&s=${seed}&pal=e07a5f.3d405b.81b29a&bg=f4efe6&m=pair&d=ios-63&x=${ARCS_DEFAULTS}`;
		await page.evaluate(
			async (hashes) => {
				// One task, microtasks in between: the state changes and its effects run, but no frame does.
				for (const hash of hashes) {
					history.replaceState(history.state, '', `#${hash}`);
					dispatchEvent(new HashChangeEvent('hashchange'));
					await Promise.resolve();
					await Promise.resolve();
				}
			},
			Array.from({ length: 30 }, (_, index) => burst(1000 + index))
		);
		await frames(page, 4);
		expect(await renderCount(page)).toBe(rendersBefore + 1);
		const last = { ...EXAMPLE, seed: '1029' };
		const expected = expectedSvgs(last, arcs);
		const tiles = await shown(page);
		expect(tiles[0].svg).toBe(expected.light);
		expect(tiles[1].svg).toBe(expected.dark);
	});

	test('changes in separate frames render once each, never twice in one frame (ENG-07)', async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const rendersBefore = await renderCount(page);
		const framesBefore = (await probeOf(page)).frames;
		for (let seed = 2000; seed < 2005; seed++) {
			await page.evaluate((seed) => {
				history.replaceState(
					history.state,
					'',
					`#v=1&p=arcs&s=${seed}&pal=e07a5f.3d405b.81b29a&bg=f4efe6&m=pair&d=ios-63&x=layers:5,curve:0.6,focus:0.5`
				);
				dispatchEvent(new HashChangeEvent('hashchange'));
			}, seed);
			await frames(page, 2);
		}
		const rendered = (await renderCount(page)) - rendersBefore;
		const elapsed = (await probeOf(page)).frames - framesBefore;
		expect(rendered).toBe(5);
		expect(rendered).toBeLessThanOrEqual(elapsed);
	});
});

test.describe('T3: Create writes its hash without side effects', () => {
	test('the first write: history, focus, and scroll stay as they are', async ({ page }) => {
		await installProbe(page);
		await openCreate(page, '/en/create/');
		const probe = await probeOf(page);
		const writes = createWrites(probe.replaceCalls);
		expect(writes.length).toBeGreaterThanOrEqual(1);
		for (const call of probe.replaceCalls) expect(call.firstArgIsNull).toBe(false);
		for (const { before, after, later } of writes) {
			expect(after!.length).toBe(before.length);
			expect(later!.length).toBe(before.length);
			expect(after!.scrollY).toBe(before.scrollY);
			expect(later!.scrollY).toBe(before.scrollY);
			expect(after!.active).toBe(before.active);
			expect(later!.active).toBe(before.active);
		}
		expect(await page.evaluate(() => history.length)).toBe(probe.initialLength);
		expect(await renderCount(page)).toBe(1);
	});

	test('a hash without design keys: written back with no render, focus on the close button, scrolled', async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page, '/en/create/', 'v=2&p=arcs&s=42&d=ios-63');
		await makeScrollable(page);
		await page.getByRole('button', { name: NOTICE_TEXT.en.close }).evaluate((button) => {
			button.setAttribute('data-probe', 'close');
			button.focus();
		});
		await page.evaluate(() => window.scrollTo(0, 150));
		await frames(page, 2);
		const callsBefore = (await probeOf(page)).replaceCalls.length;
		const rendersBefore = await renderCount(page);
		const designHash = await page.evaluate(() => location.hash);
		await page.evaluate(() => (location.hash = 'faq'));
		await expect.poll(async () => page.evaluate(() => location.hash)).toBe(designHash);
		await frames(page, 3);
		const probe = await probeOf(page);
		const writes = createWrites(probe.replaceCalls.slice(callsBefore));
		expect(writes).toHaveLength(1);
		for (const call of probe.replaceCalls) expect(call.firstArgIsNull).toBe(false);
		const [{ before, after, later }] = writes;
		expect(before.scrollY).toBe(150);
		expect(before.active).toBe('close');
		for (const snapshot of [after!, later!]) {
			expect(snapshot.length).toBe(before.length);
			expect(snapshot.scrollY).toBe(before.scrollY);
			expect(snapshot.active).toBe(before.active);
			expect(snapshot.renders).toBe(before.renders);
		}
		expect(await renderCount(page)).toBe(rendersBefore);
	});

	test('a pasted link: written back, one render, focus and scroll untouched', async ({ page }) => {
		await installProbe(page);
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await makeScrollable(page);
		await page.locator('main#main').evaluate((main) => {
			main.setAttribute('data-probe', 'main');
			main.focus();
		});
		await page.evaluate(() => window.scrollTo(0, 150));
		await frames(page, 2);
		const callsBefore = (await probeOf(page)).replaceCalls.length;
		const rendersBefore = await renderCount(page);
		// A partial link, so the canonical hash differs from it and Create has to write.
		await page.evaluate(() => (location.hash = 'p=waves&s=7'));
		await expect.poll(async () => isWritten(await hashParams(page))).toBe(true);
		await frames(page, 3);
		const probe = await probeOf(page);
		const writes = createWrites(probe.replaceCalls.slice(callsBefore));
		expect(writes.length).toBeGreaterThanOrEqual(1);
		for (const call of probe.replaceCalls) expect(call.firstArgIsNull).toBe(false);
		for (const { before, after, later } of writes) {
			expect(before.scrollY).toBe(150);
			expect(before.active).toBe('main');
			for (const snapshot of [after!, later!]) {
				expect(snapshot.length).toBe(before.length);
				expect(snapshot.scrollY).toBe(before.scrollY);
				expect(snapshot.active).toBe(before.active);
			}
		}
		expect(await renderCount(page)).toBe(rendersBefore + 1);
		expect((await hashParams(page)).p).toBe('waves');
	});

	test('history.length grows only by the entry the paste itself made', async ({ page }) => {
		await installProbe(page);
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const before = await page.evaluate(() => history.length);
		await page.evaluate(() => (location.hash = 'p=hills&s=2'));
		await expect.poll(async () => (await hashParams(page)).p).toBe('hills');
		await expect.poll(async () => isWritten(await hashParams(page))).toBe(true);
		await frames(page, 3);
		expect(await page.evaluate(() => history.length)).toBe(before + 1);
	});

	test('Shuffle: one write with only a new seed, one render, no reload, focus and scroll untouched (PAT-04)', async ({
		page
	}) => {
		await installProbe(page);
		// Counted here: the falette:render entries are cleared every 200 renders (frame-scheduler.ts).
		await page.addInitScript(() => {
			(window as unknown as { __renders: number }).__renders = 0;
			new PerformanceObserver((list) => {
				const count = list.getEntriesByName('falette:render').length;
				(window as unknown as { __renders: number }).__renders += count;
			}).observe({ type: 'measure' });
		});
		const renders = () =>
			page.evaluate(() => (window as unknown as { __renders: number }).__renders);
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await makeScrollable(page);
		await page.getByRole('button', { name: 'Shuffle' }).evaluate((button) => {
			button.setAttribute('data-probe', 'shuffle');
			button.focus();
		});
		await page.evaluate(() => window.scrollTo(0, 150));
		await frames(page, 2);
		const callsBefore = (await probeOf(page)).replaceCalls.length;
		const rendersBefore = await renders();
		const hashchangesBefore = (await probeOf(page)).hashchanges;
		const paramsBefore = await hashParams(page);
		await page.keyboard.press('Enter');
		await expect.poll(async () => (await hashParams(page)).s).not.toBe(paramsBefore.s);
		await frames(page, 3);
		const probe = await probeOf(page);
		const writes = createWrites(probe.replaceCalls.slice(callsBefore));
		expect(writes).toHaveLength(1);
		const [{ before, after, later }] = writes;
		expect(before.scrollY).toBe(150);
		expect(before.active).toBe('shuffle');
		for (const snapshot of [after!, later!]) {
			expect(snapshot.length).toBe(before.length);
			expect(snapshot.scrollY).toBe(before.scrollY);
			expect(snapshot.active).toBe(before.active);
		}
		expect(probe.hashchanges).toBe(hashchangesBefore);
		expect(await renders()).toBe(rendersBefore + 1);
		expect({ ...(await hashParams(page)), s: paramsBefore.s }).toEqual(paramsBefore);
	});
});

test.describe('client-side navigation (catalog notes of session 2)', () => {
	test('SvelteKit handles clicks on any anchor of the document', async ({ page }) => {
		// Evidence for the tests below: the router listens on <html>, so an anchor appended to the
		// body is a client-side navigation, not a page load.
		await page.goto('/en/', { waitUntil: 'networkidle' });
		await page.evaluate(() => document.documentElement.setAttribute('data-test-same-document', ''));
		await clickInsertedLink(page, '/id/');
		await expect(page).toHaveURL('/id/');
		await expect(page.locator('html')).toHaveAttribute('data-test-same-document', '');
	});

	for (const [from, to] of [
		['id', 'en'],
		['en', 'id']
	] as const) {
		test(`switching /${from}/create/ to /${to}/create/ reuses the page, design, and open notice`, async ({
			page
		}) => {
			await installProbe(page);
			await openCreate(
				page,
				`/${from}/create/`,
				'v=1&p=tidak-ada&s=42&pal=e07a5f.3d405b.81b29a&bg=f4efe6&m=pair&d=ios-63'
			);
			await expect(page.getByRole('alert')).toContainText(NOTICE_TEXT[from].unknownPattern);
			await page.evaluate(() => {
				const heading = document.querySelector('h1')!;
				(heading as HTMLElement & { testMarker?: string }).testMarker = 'same element';
				document.documentElement.setAttribute('data-test-same-document', '');
			});
			const tilesBefore = await shown(page);
			const hash = await page.evaluate(() => location.hash);
			const renders = await renderCount(page);
			const hashchanges = (await probeOf(page)).hashchanges;

			await clickInsertedLink(page, `/${to}/create/`, true);
			await expect(page).toHaveURL(`/${to}/create/${hash}`);
			await expect(page.locator('html')).toHaveAttribute('lang', to);
			await frames(page, 3);

			await expect(page.locator('html')).toHaveAttribute('data-test-same-document', '');
			expect(
				await page.evaluate(
					() => (document.querySelector('h1') as HTMLElement & { testMarker?: string }).testMarker
				)
			).toBe('same element');
			const tilesAfter = await shown(page);
			expect(tilesAfter.map(({ src }) => src)).toEqual(tilesBefore.map(({ src }) => src));
			expect(await page.evaluate(() => location.hash)).toBe(hash);
			expect(await renderCount(page)).toBe(renders);
			expect((await probeOf(page)).hashchanges).toBe(hashchanges);
			// Only the texts changed.
			const lightAlt =
				to === 'en' ? 'Arcs wallpaper, light version' : 'Wallpaper Arcs versi terang';
			const darkAlt = to === 'en' ? 'Arcs wallpaper, dark version' : 'Wallpaper Arcs versi gelap';
			expect(tilesAfter.map(({ alt }) => alt)).toEqual([lightAlt, darkAlt]);
			expect(tilesAfter.map(({ caption }) => caption)).toEqual(
				to === 'en' ? ['Light', 'Dark'] : ['Terang', 'Gelap']
			);
			await expect(page.getByRole('alert')).toContainText(NOTICE_TEXT[to].unknownPattern);
			await expect(page.getByRole('alert').getByRole('button')).toHaveText(NOTICE_TEXT[to].close);
		});
	}

	test('a same-page link to #main: hashchange, same design, focus on <main>, no render', async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await makeScrollable(page);
		const renders = await renderCount(page);
		const before = await shown(page);
		const hashchanges = (await probeOf(page)).hashchanges;
		const callsBefore = (await probeOf(page)).replaceCalls.length;

		await clickInsertedLink(page, '#main');
		await expect.poll(async () => (await probeOf(page)).hashchanges).toBeGreaterThan(hashchanges);
		await expect.poll(async () => page.evaluate(() => location.hash)).toBe(`#${EXAMPLE_HASH}`);
		await frames(page, 3);

		await expect(page.locator('main#main')).toBeFocused();
		expect((await shown(page)).map(({ src }) => src)).toEqual(before.map(({ src }) => src));
		expect(await renderCount(page)).toBe(renders);
		const probe = await probeOf(page);
		for (const call of probe.replaceCalls) expect(call.firstArgIsNull).toBe(false);
		for (const { before, after, later } of createWrites(probe.replaceCalls.slice(callsBefore))) {
			expect(after!.length).toBe(before.length);
			expect(later!.active).toBe(before.active);
			expect(later!.scrollY).toBe(before.scrollY);
		}
	});

	test('after the #main link one Back changes nothing', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const before = await shown(page);
		const renders = await renderCount(page);
		await clickInsertedLink(page, '#main');
		await expect.poll(async () => page.evaluate(() => location.hash)).toBe(`#${EXAMPLE_HASH}`);
		await frames(page, 3);
		await page.goBack();
		await frames(page, 3);
		await expect(page).toHaveURL(`/en/create/#${EXAMPLE_HASH}`);
		expect((await shown(page)).map(({ src }) => src)).toEqual(before.map(({ src }) => src));
		expect(await renderCount(page)).toBe(renders);
	});

	test('Back from Create returns to Home, in the same document', async ({ page }) => {
		await installProbe(page);
		await page.goto('/en/', { waitUntil: 'networkidle' });
		await page.evaluate(() => document.documentElement.setAttribute('data-test-same-document', ''));
		await clickInsertedLink(page, '/en/create/');
		await expect(page.locator(`${PREVIEW} figure`)).toHaveCount(2);
		await expect.poll(async () => isWritten(await hashParams(page))).toBe(true);
		await frames(page, 3);
		await page.goBack();
		await expect(page).toHaveURL('/en/');
		await expect(page.locator('html')).toHaveAttribute('data-test-same-document', '');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.home.heading);
	});
});

/**
 * Whether a built chunk is the module of one pattern: it has a `generate` and describes exactly one
 * pattern, unlike the page's own code, which lists all four. Chunk names are hashes.
 */
function isPatternModule(body: string) {
	return (
		body.includes('generate') &&
		/id:\s*["'`](arcs|hills|waves|gradient)["'`]/.test(body) &&
		(body.match(/category:/g) ?? []).length === 1
	);
}

test.describe('navigation to another URL while Create is open (SHR-01)', () => {
	test('a link to this page without a hash: the design hash comes back, same document, no render', async ({
		page
	}) => {
		await installProbe(page);
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		await page.evaluate(() => document.documentElement.setAttribute('data-test-same-document', ''));
		const before = await shown(page);
		const renders = await renderCount(page);
		const entries = await page.evaluate(() => history.length);

		await clickInsertedLink(page, '/en/create/');
		// The navigation has landed once its history entry is there; only then is the hash worth reading.
		await expect.poll(() => page.evaluate(() => history.length)).toBe(entries + 1);
		await expect.poll(async () => page.evaluate(() => location.hash)).toBe(`#${EXAMPLE_HASH}`);
		await frames(page, 3);

		await expect(page.locator('html')).toHaveAttribute('data-test-same-document', '');
		expect((await shown(page)).map(({ src }) => src)).toEqual(before.map(({ src }) => src));
		expect(await renderCount(page)).toBe(renders);
		for (const call of (await probeOf(page)).replaceCalls) expect(call.firstArgIsNull).toBe(false);
	});

	test('a link to this page without a hash, after the design was changed by a pasted link', async ({
		page
	}) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const other = EXAMPLE_HASH.replace('s=42', 's=77');
		await page.evaluate((hash) => (location.hash = hash), other);
		await expect.poll(async () => (await hashParams(page)).s).toBe('77');
		await frames(page, 3);
		const entries = await page.evaluate(() => history.length);

		await clickInsertedLink(page, '/en/create/');
		await expect.poll(() => page.evaluate(() => history.length)).toBe(entries + 1);
		await expect.poll(async () => page.evaluate(() => location.hash)).toBe(`#${other}`);
	});

	test('a click while the pattern modules are still loading stays a client-side navigation', async ({
		page
	}) => {
		// The first hash write used to take the place of a navigation on its way, so the click was
		// lost and the visitor stayed on Create. The pattern chunks are told apart
		// by what they hold; they and the pages loaded after the click are slowed down so the click
		// lands in the window.
		let clicked = false;
		let patternRequested!: () => void;
		const seenPatternChunk = new Promise<void>((resolve) => (patternRequested = resolve));
		await page.route('**/_app/immutable/**/*.js', async (route) => {
			const response = await route.fetch();
			const body = await response.text();
			const isPattern = isPatternModule(body);
			if (isPattern) {
				patternRequested();
				await new Promise((resolve) => setTimeout(resolve, 700));
			} else if (clicked) {
				await new Promise((resolve) => setTimeout(resolve, 1800));
			}
			await route.fulfill({ response, body });
		});
		const documents: string[] = [];
		page.on('request', (request) => {
			if (clicked && request.isNavigationRequest()) documents.push(request.url());
		});

		// No hash: the first write has something to complete, which is what could replace the click.
		await page.goto('/en/create/', { waitUntil: 'commit' });
		await seenPatternChunk;
		await page.evaluate(() => document.documentElement.setAttribute('data-test-same-document', ''));
		clicked = true;
		await clickInsertedLink(page, '/en/');

		await expect(page).toHaveURL('/en/', { timeout: 15_000 });
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.home.heading);
		await expect(page.locator('html')).toHaveAttribute('data-test-same-document', '');
		expect(documents).toEqual([]);
	});
});

test.describe('reading a link (Appendix B)', () => {
	// Cases without `d` expect the size of the screen, so the screen is the same in every browser.
	test.use({ screen: { width: 1280, height: 720 } });

	interface ReadCase {
		name: string;
		input: string;
		expected: Record<string, string>;
		absent?: string[];
		seedIsRandom?: boolean;
	}

	const cases: ReadCase[] = [
		{
			name: 'missing keys take the starting values of the pattern',
			input: 'p=hills',
			expected: {
				v: '1',
				p: 'hills',
				pal: SENJA,
				bg: 'auto',
				m: 'pair',
				x: 'layers:5,height:0.5,softness:0.6'
			},
			seedIsRandom: true
		},
		{
			name: 'params are rounded to their step and clamped to their range',
			input: 'p=arcs&s=42&x=layers:3.5,curve:9,focus:-2',
			expected: { s: '42', x: 'layers:4,curve:1,focus:0' }
		},
		{
			name: 'params above the range are clamped to the maximum',
			input: 'p=arcs&s=42&x=layers:99',
			expected: { x: 'layers:12,curve:0.6,focus:0.5' }
		},
		{
			name: 'invalid HEX in pal is dropped',
			input: 'p=arcs&s=42&pal=e07a5f.zzzzzz.3d405b',
			expected: { pal: 'e07a5f.3d405b' }
		},
		{
			name: 'more than 5 colors: the first five',
			input: 'p=arcs&s=42&pal=111111.222222.333333.444444.555555.666666',
			expected: { pal: '111111.222222.333333.444444.555555' }
		},
		{
			name: 'an empty pal is missing: the starting palette',
			input: 'p=arcs&s=42&pal=',
			expected: { pal: SENJA }
		},
		{
			name: 'an invalid bg is missing: automatic background',
			input: 'p=arcs&s=42&bg=zzz',
			expected: { bg: 'auto' }
		},
		{
			name: 'a valid bg is kept',
			input: 'p=arcs&s=42&bg=f4efe6',
			expected: { bg: 'f4efe6' }
		},
		{
			name: 'an unknown d is missing, without a notice: the detected size',
			input: 'p=arcs&s=42&d=tidak-ada',
			expected: { w: '1280', h: '720' },
			absent: ['d']
		},
		{
			name: 'w and h are rounded to pixels',
			input: 'p=arcs&s=42&w=3000.4&h=2000.6',
			expected: { w: '3000', h: '2001' },
			absent: ['d']
		},
		{
			name: 'w and h are clamped to 320–7680',
			input: 'p=arcs&s=42&w=100&h=9999',
			expected: { w: '320', h: '7680' }
		},
		{
			name: 'a custom size replaces d',
			input: 'p=arcs&s=42&w=3000&h=2000',
			expected: { w: '3000', h: '2000' },
			absent: ['d']
		},
		{
			name: 'a key that appears twice uses the first value',
			input: 's=1&s=2&p=arcs',
			expected: { s: '1' }
		},
		{
			name: 'unknown keys are ignored and not written',
			input: 'foo=bar&p=arcs&s=42',
			expected: { s: '42' },
			absent: ['foo']
		},
		{
			name: 'o and fx are neither read nor written in the MVP',
			input: 'p=arcs&s=42&o=landscape&fx=grain.scanlines',
			expected: { s: '42' },
			absent: ['o', 'fx']
		},
		{
			name: 'an unreadable m is missing: pair',
			input: 'p=arcs&s=42&m=zzz',
			expected: { m: 'pair' }
		},
		{
			name: 'an empty s is missing: a random seed',
			input: 'p=arcs&s=',
			expected: { p: 'arcs' },
			seedIsRandom: true
		},
		{
			name: 'a link with no design keys (#faq) is not a design: starting values',
			input: 'faq',
			expected: { p: 'arcs', pal: SENJA, bg: 'auto', m: 'pair' },
			absent: ['faq'],
			seedIsRandom: true
		}
	];

	for (const { name, input, expected, absent = [], seedIsRandom = false } of cases) {
		test(name, async ({ page }) => {
			await openCreate(page, '/en/create/', input);
			const params = await hashParams(page);
			expect(params).toMatchObject(expected);
			for (const key of absent) expect(params).not.toHaveProperty(key);
			if (seedIsRandom) expect(params.s).toMatch(/^[1-9]\d{0,4}$/);
			await expect(page.getByRole('alert')).toHaveCount(0);
		});
	}
});

test.describe('device detection (DEV-03)', () => {
	interface Screen {
		name: string;
		screen: [number, number];
		ratio: number;
		touch?: boolean;
		expected: Record<string, string>;
	}

	// Sizes are screen × devicePixelRatio, rounded; arithmetic in the comments.
	const screens: Screen[] = [
		{
			name: '402 × 874 @3 touch is ios-63 (1206 × 2622)',
			screen: [402, 874],
			ratio: 3,
			touch: true,
			expected: { d: 'ios-63' }
		},
		{
			name: 'a phone reporting landscape (874 × 402 @3) is read as portrait',
			screen: [874, 402],
			ratio: 3,
			touch: true,
			expected: { d: 'ios-63' }
		},
		{
			name: '440 × 956 @3 touch is ios-69 (1320 × 2868)',
			screen: [440, 956],
			ratio: 3,
			touch: true,
			expected: { d: 'ios-69' }
		},
		{
			name: '412 × 915 @2.625 touch is and-fhd20 (1082 × 2402, within 1%)',
			screen: [412, 915],
			ratio: 2.625,
			touch: true,
			expected: { d: 'and-fhd20' }
		},
		{
			name: '412 × 915 @2.75 touch is this screen (1133 × 2516)',
			screen: [412, 915],
			ratio: 2.75,
			touch: true,
			expected: { w: '1133', h: '2516' }
		},
		{
			name: '1032 × 1376 @2 touch is ipad-pro-13 (2064 × 2752)',
			screen: [1032, 1376],
			ratio: 2,
			touch: true,
			expected: { d: 'ipad-pro-13' }
		},
		{
			name: 'a tablet reporting landscape (1376 × 1032 @2) is read as portrait',
			screen: [1376, 1032],
			ratio: 2,
			touch: true,
			expected: { d: 'ipad-pro-13' }
		},
		{
			name: '1090 × 2424 touch: 10 and 24 px off and-fhd20 is exactly 1% of 2400, so a match',
			screen: [1090, 2424],
			ratio: 1,
			touch: true,
			expected: { d: 'and-fhd20' }
		},
		{
			name: '1091 × 2424 touch: 11 px off 1080 is more than 1%, so this screen',
			screen: [1091, 2424],
			ratio: 1,
			touch: true,
			expected: { w: '1091', h: '2424' }
		},
		{
			name: '1536 × 864 @1.25 is desk-fhd (1920 × 1080)',
			screen: [1536, 864],
			ratio: 1.25,
			expected: { d: 'desk-fhd' }
		},
		{
			name: '2560 × 1440 @1.5 is desk-4k (3840 × 2160)',
			screen: [2560, 1440],
			ratio: 1.5,
			expected: { d: 'desk-4k' }
		},
		{
			name: '1470 × 956 @2 is this screen (2940 × 1912), not mba-13',
			screen: [1470, 956],
			ratio: 2,
			expected: { w: '2940', h: '1912' }
		},
		{
			name: '1280 × 720 @1 is this screen',
			screen: [1280, 720],
			ratio: 1,
			expected: { w: '1280', h: '720' }
		},
		{
			name: '1939 × 1212 is lap-wuxga: 19 of 1920 and 12 of 1200 is exactly 1%',
			screen: [1939, 1212],
			ratio: 1,
			expected: { d: 'lap-wuxga' }
		},
		{
			name: '1939 × 1213 is this screen: 13 of 1200 is more than 1%',
			screen: [1939, 1213],
			ratio: 1,
			expected: { w: '1939', h: '1213' }
		},
		{
			name: 'a portrait screen without touch is not turned (1080 × 1920)',
			screen: [1080, 1920],
			ratio: 1,
			expected: { w: '1080', h: '1920' }
		},
		{
			name: 'small screens are lifted to 320 per side (300 × 200)',
			screen: [300, 200],
			ratio: 1,
			expected: { w: '320', h: '320' }
		},
		{
			name: 'huge screens are cut to 7680 per side (5000 × 3000 @2)',
			screen: [5000, 3000],
			ratio: 2,
			expected: { w: '7680', h: '6000' }
		}
	];

	for (const { name, screen, ratio, touch = false, expected } of screens) {
		test.describe(name, () => {
			test.use({
				screen: { width: screen[0], height: screen[1] },
				viewport: { width: Math.min(screen[0], 1000), height: Math.min(screen[1], 800) },
				deviceScaleFactor: ratio,
				hasTouch: touch
			});

			test('Create writes the detected size to the link', async ({ page }) => {
				await openCreate(page, '/en/create/');
				const params = await hashParams(page);
				expect(params).toMatchObject(expected);
				if ('d' in expected) {
					expect(params).not.toHaveProperty('w');
					expect(params).not.toHaveProperty('h');
				} else {
					expect(params).not.toHaveProperty('d');
				}
			});
		});
	}

	test.describe('on a touch screen', () => {
		test.use({ hasTouch: true });

		test('the emulation reports a coarse primary pointer, so the touch cases above run in the browser', async ({
			page
		}) => {
			await page.goto('/en/create/');
			expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
		});
	});

	test.describe('a size in the link wins over detection', () => {
		test.use({ screen: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 });

		test('d=ios-69 stays', async ({ page }) => {
			await openCreate(page, '/en/create/', 'p=arcs&s=42&d=ios-69');
			expect(await hashParams(page)).toMatchObject({ d: 'ios-69' });
		});

		test('w and h stay', async ({ page }) => {
			await openCreate(page, '/en/create/', 'p=arcs&s=42&w=3000&h=2000');
			const params = await hashParams(page);
			expect(params).toMatchObject({ w: '3000', h: '2000' });
			expect(params).not.toHaveProperty('d');
		});
	});

	test.describe('the preview follows the detected size (DEV-05)', () => {
		test.use({
			screen: { width: 402, height: 874 },
			viewport: { width: 402, height: 874 },
			deviceScaleFactor: 3,
			hasTouch: true
		});

		test('both images have the ratio of ios-63', async ({ page }) => {
			await openCreate(page, '/en/create/');
			for (const { width, height } of await imageRects(page)) {
				expect(Math.abs(height - (width * 2622) / 1206)).toBeLessThanOrEqual(1);
			}
		});
	});
});

test.describe('layout of the preview (DEV-05, MODE-03)', () => {
	interface Placement {
		viewport: [number, number];
		hash: string;
		size: [number, number];
		arrangement?: Arrangement;
	}

	const size = (id: string): [number, number] => [allPresets[id].width, allPresets[id].height];

	const placements: Placement[] = [
		// The three of the plan, at 1024 × 900.
		{ viewport: [1024, 900], hash: 'd=ios-63', size: size('ios-63'), arrangement: 'side' },
		{ viewport: [1024, 900], hash: 'd=desk-uw', size: size('desk-uw'), arrangement: 'stacked' },
		// Session 4: next to the 380 px panel the stage is narrower, and the formula stacks these two
		// (they went side by side on the full-width interim stage of session 3).
		{ viewport: [1024, 900], hash: 'w=1200&h=1000', size: [1200, 1000], arrangement: 'stacked' },
		{ viewport: [1440, 900], hash: 'd=desk-fhd', size: size('desk-fhd'), arrangement: 'stacked' },
		{ viewport: [600, 1200], hash: 'd=desk-uw', size: size('desk-uw'), arrangement: 'stacked' }
	];

	for (const viewport of [
		[1280, 900],
		[1536, 864],
		[800, 1000],
		[390, 844],
		[2560, 1440]
	] as const) {
		for (const id of ['and-fhd20', 'ios-63', 'ipad-pro-13', 'mba-13', 'desk-uw', 'desk-5k']) {
			placements.push({ viewport: [viewport[0], viewport[1]], hash: `d=${id}`, size: size(id) });
		}
	}

	for (const { viewport, hash, size, arrangement } of placements) {
		const label = `${viewport[0]} × ${viewport[1]}, ${hash}`;

		test(`${label}: images have the wallpaper ratio and the width of the formula`, async ({
			page
		}) => {
			await page.setViewportSize({ width: viewport[0], height: viewport[1] });
			await openCreate(page, '/en/create/', `p=arcs&s=42&${hash}`);
			const ratio = size[0] / size[1];
			const rects = await imageRects(page);
			expect(rects).toHaveLength(2);

			// DEV-05: not stretched, to within 1 px.
			for (const { width, height } of rects) {
				expect(Math.abs(height - width / ratio)).toBeLessThanOrEqual(1);
			}
			expect(Math.abs(rects[0].width - rects[1].width)).toBeLessThanOrEqual(1);

			const box = await stageBox(page);
			// The stage takes the height the page leaves it, and the page does not scroll (PRD 8.1).
			const room = await remainingHeight(page);
			expect(Math.abs(box.outerHeight - room.expected)).toBeLessThanOrEqual(1);
			expect(room.scrolls).toBe(false);
			const actual = arrangementOf(rects);
			const chosen = choose(box, ratio);
			if (chosen !== 'tie') expect(actual).toBe(chosen);
			if (arrangement !== undefined) expect(actual).toBe(arrangement);
			expect(Math.abs(rects[0].width - predictedWidth(actual, box, ratio))).toBeLessThanOrEqual(1);
		});
	}

	test('the frame is a 4 px line and a 2 px gap around each image', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		const boxes = await page.locator(`${PREVIEW} img`).evaluateAll((images) =>
			images.map((image) => {
				let frame: HTMLElement | null = image.parentElement;
				while (frame !== null && parseFloat(getComputedStyle(frame).borderTopWidth) === 0) {
					frame = frame.parentElement;
				}
				if (frame === null) return null;
				const outer = frame.getBoundingClientRect();
				const inner = image.getBoundingClientRect();
				const style = getComputedStyle(frame);
				return {
					border: parseFloat(style.borderTopWidth),
					left: inner.left - outer.left,
					top: inner.top - outer.top,
					right: outer.right - inner.right,
					bottom: outer.bottom - inner.bottom
				};
			})
		);
		for (const frame of boxes) {
			expect(frame).not.toBeNull();
			expect(frame!.border).toBe(4);
			for (const side of [frame!.left, frame!.top, frame!.right, frame!.bottom]) {
				expect(Math.abs(side - 6)).toBeLessThanOrEqual(0.5);
			}
		}
	});

	test('forced colors: the frame keeps its own colors, with a CanvasText line', async ({
		page
	}) => {
		await page.emulateMedia({ forcedColors: 'active' });
		await openCreate(page, '/en/create/', EXAMPLE_HASH);
		expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
		const result = await page
			.locator(`${PREVIEW} img`)
			.first()
			.evaluate((image) => {
				let frame: HTMLElement | null = image.parentElement;
				while (frame !== null && parseFloat(getComputedStyle(frame).borderTopWidth) === 0) {
					frame = frame.parentElement;
				}
				const probe = document.createElement('div');
				probe.style.color = 'CanvasText';
				document.body.append(probe);
				const canvasText = getComputedStyle(probe).color;
				probe.remove();
				if (frame === null) return null;
				const style = getComputedStyle(frame);
				return {
					canvasText,
					adjustKnown: CSS.supports('forced-color-adjust', 'none'),
					adjust: style.forcedColorAdjust,
					colors: [
						style.borderTopColor,
						style.borderRightColor,
						style.borderBottomColor,
						style.borderLeftColor
					],
					loaded: (image as HTMLImageElement).naturalWidth > 0
				};
			});
		expect(result).not.toBeNull();
		// Safari does not support `forced-color-adjust` yet: the WebKit build in CI has no such
		// property, so the page cannot opt the frame out and there is nothing to check about it. The
		// browser is asked about the property, not named, so this statement applies by itself as soon
		// as WebKit supports it. The other three statements apply in every browser.
		if (result!.adjustKnown) {
			expect(result!.adjust).toBe('none');
		} else {
			test.info().annotations.push({
				type: 'note',
				description: "this browser does not support forced-color-adjust, so 'none' was not checked"
			});
		}
		expect(result!.colors).toEqual(Array(4).fill(result!.canvasText));
		expect(result!.loaded).toBe(true);
	});
});

test.describe('no horizontal scroll (NFR responsive)', () => {
	for (const colorScheme of ['light', 'dark'] as const) {
		for (const lang of ['en', 'id']) {
			test.describe(`${lang}, ${colorScheme} theme`, () => {
				test.use({ colorScheme });

				for (const width of [360, 390, 800, 1280, 2560]) {
					test(`${width} px wide`, async ({ page }) => {
						await page.setViewportSize({ width, height: 800 });
						for (const hash of ['d=ios-63', 'd=desk-uw', 'w=320&h=7680', 'w=7680&h=320']) {
							await openCreate(page, `/${lang}/create/`, `p=arcs&s=42&${hash}`);
							await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
							const fit = await page.evaluate(() => {
								const root = document.documentElement;
								const images = [...document.querySelectorAll('img')].map((image) =>
									image.getBoundingClientRect()
								);
								return {
									rootOverflow: root.scrollWidth - root.clientWidth,
									bodyOverflow: document.body.scrollWidth - root.clientWidth,
									inside: images.every(
										({ left, right }) => left >= -0.5 && right <= root.clientWidth + 0.5
									)
								};
							});
							expect(fit, hash).toEqual({ rootOverflow: 0, bodyOverflow: 0, inside: true });
						}
					});
				}
			});
		}
	}
});

test.describe('accessibility (NFR Aksesibilitas)', () => {
	for (const colorScheme of ['light', 'dark'] as const) {
		test.describe(`${colorScheme} theme`, () => {
			test.use({ colorScheme });

			for (const lang of ['en', 'id']) {
				test(`/${lang}/create/ with the design loaded passes axe`, async ({ page }) => {
					await openCreate(page, `/${lang}/create/`, EXAMPLE_HASH);
					await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
					const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
					expect(violations).toEqual([]);
				});

				test(`/${lang}/create/ with a notice open passes axe`, async ({ page }) => {
					await openCreate(page, `/${lang}/create/`, 'v=2&p=tidak-ada&s=42&d=ios-63');
					await expect(page.getByRole('alert')).toHaveCount(1);
					const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
					expect(violations).toEqual([]);
				});

				test(`/${lang}/create/ as a skeleton, before the scripts run, passes axe`, async ({
					page
				}) => {
					// No script reaches the page, so what axe sees is the prerendered HTML and its CSS.
					await page.route('**/*.js', (route) => route.abort());
					await page.goto(`/${lang}/create/`);
					await expect(page.locator('img')).toHaveCount(0);
					await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
					const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
					expect(violations).toEqual([]);
				});
			}
		});
	}
});
