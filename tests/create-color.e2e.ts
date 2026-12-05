import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import en from '../src/lib/i18n/en.json' with { type: 'json' };
import id from '../src/lib/i18n/id.json' with { type: 'json' };
import { manualStart, nextSlotColor } from '../src/lib/components/create/colors';
import { resolveColors } from '../src/lib/engine/palette';
import { CURATED_PALETTES } from '../src/lib/palettes/curated';
import { harmonyPalette } from '../src/lib/palettes/harmony';
import { expect, test } from './helpers/site';

/** LIVE_WRITE_INTERVAL of design.svelte.ts, which this node test cannot import ($app/navigation). */
const LIVE_WRITE_INTERVAL = 500;

// Browser tests of the Color panel (COL-01 to COL-05, ENG-07, ENG-11, MODE-02, PAT-04, PRD 8.1,
// NFR Aksesibilitas), written from docs/laporan/fase-1b/06-panel-warna/rencana.md ("Cara menguji",
// Browser) and FaL's answers at the top of that plan.

const PREVIEW = 'section[aria-label="Preview"]';
const SENJA = '81b29a.f2cc8f.e07a5f.3d405b';
const ARCS = 'layers:5,curve:0.6,focus:0.5';
const EXAMPLE_HASH = `v=1&p=arcs&s=42&pal=${SENJA}&bg=auto&m=pair&d=ios-63&x=${ARCS}`;
// Light blue on its own background: too similar in the light variant (COL-05).
const SIMILAR_HASH = 'v=1&p=arcs&s=7&pal=c5e2fd&bg=c5e2fd&m=pair&d=ios-63&x=layers:3';
// Five colors, three layers: slots 4 and 5 are not drawn (ENG-11).
const LAUT = CURATED_PALETTES.find((palette) => palette.id === 'laut')!;
const LAUT_HASH = `v=1&p=arcs&s=42&pal=${LAUT.colors.join('.')}&bg=auto&m=pair&d=ios-63&x=layers:3`;
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const LINK_KEYS = ['v', 'p', 's', 'pal', 'bg', 'm', 'd', 'w', 'h', 'x'];
/** Phone and tablet, where the Color panel is a sheet (PRD 8.1). */
const SHEET_SIZES = [
	[390, 844],
	[800, 1000]
] as const;

const TEXT = { en, id } as const;
type Lang = keyof typeof TEXT;

declare global {
	interface Window {
		__renders: number;
		__frames: number;
		__moves: number;
		__pointerId: number;
		__randomQueue: number[];
		__setViewportHeight: (height: number | null) => void;
		__hashWrites: number;
	}
}

async function hashParams(page: Page): Promise<Record<string, string>> {
	const hash = await page.evaluate(() => location.hash);
	return Object.fromEntries(new URLSearchParams(hash.slice(1)));
}

const palOf = async (page: Page) => (await hashParams(page)).pal.split('.');

/** Opens Create and waits until both wallpapers show and the hash holds the whole design. */
async function openCreate(page: Page, path: string, hash = EXAMPLE_HASH) {
	await page.goto(`${path}#${hash}`);
	await expect(page.locator(`${PREVIEW} figure img`)).toHaveCount(2);
	await expect.poll(async () => 'x' in (await hashParams(page))).toBe(true);
}

const panel = (page: Page, lang: Lang = 'en') =>
	page.getByRole('complementary', { name: TEXT[lang].create.panel.label });

const rowHead = (page: Page, lang: Lang = 'en') =>
	panel(page, lang).getByRole('heading', { level: 2 }).getByRole('button').nth(2);

/** Opens the Color row on desktop and returns the row as the scope of the panel. */
async function openRow(page: Page, lang: Lang = 'en'): Promise<Locator> {
	await rowHead(page, lang).click();
	await expect(rowHead(page, lang)).toHaveAttribute('aria-expanded', 'true');
	const scope = panel(page, lang);
	await expect(
		scope.getByRole('radiogroup', { name: TEXT[lang].create.section.color })
	).toBeVisible();
	return scope;
}

/** Opens the Color sheet below 1024 px and returns it. */
async function openSheet(page: Page, lang: Lang = 'en'): Promise<Locator> {
	await page.locator('[data-card="color"]').click();
	const sheet = page.getByRole('dialog', { name: TEXT[lang].create.section.color });
	await expect(sheet).toBeVisible();
	await expect(
		sheet.getByRole('radiogroup', { name: TEXT[lang].create.section.color })
	).toBeVisible();
	return sheet;
}

/** Locators of the panel's parts inside a scope (the row or the sheet). */
function parts(scope: Locator, lang: Lang = 'en') {
	const c = TEXT[lang].create.color;
	const toolbar = scope.getByRole('toolbar', { name: c.slots });
	return {
		palettes: scope.getByRole('radiogroup', { name: TEXT[lang].create.section.color }),
		cards: scope
			.getByRole('radiogroup', { name: TEXT[lang].create.section.color })
			.getByRole('radio'),
		harmony: scope.locator('[aria-haspopup="listbox"]'),
		harmonyList: scope.getByRole('listbox', { name: c.harmonyList }),
		shuffle: scope.getByRole('button', { name: c.shuffle, exact: true }),
		toolbar,
		slots: toolbar.locator('button[aria-pressed]'),
		add: scope.getByRole('button', { name: c.add, exact: true }),
		box: (n: number) =>
			scope.getByRole('button', { name: c.editing.replace('{n}', String(n)), exact: true }),
		hex: scope.getByRole('textbox', { name: c.hex, exact: true }),
		remove: scope.getByRole('button', { name: c.remove, exact: true }),
		hexAlert: scope.getByRole('alert').filter({ hasText: c.hexInvalid }),
		area: scope.getByRole('slider', { name: c.area, exact: true }),
		hue: scope.getByRole('slider', { name: c.hue, exact: true }),
		modes: scope.getByRole('radiogroup', { name: c.background, exact: true }),
		auto: scope.getByRole('radio', { name: c.auto, exact: true }),
		manual: scope.getByRole('radio', { name: c.manual, exact: true }),
		backgroundBox: scope.getByRole('button', { name: c.backgroundHue, exact: true }),
		warning: scope.getByRole('status').filter({ hasText: c.similarTitle })
	};
}

/** True when the page scrolls sideways. */
const scrollsX = (page: Page) =>
	page.evaluate(() => {
		const root = document.scrollingElement!;
		return root.scrollWidth > root.clientWidth;
	});

/** Light and dark fill of every slot as the page draws them. */
const slotFills = (slots: Locator) =>
	slots.evaluateAll((buttons) =>
		buttons.map((button) => {
			const [light, dark] = button.querySelectorAll('polygon');
			return { light: light.getAttribute('fill'), dark: dark.getAttribute('fill') };
		})
	);

/** The halves the engine draws for this palette and background (MODE-02). */
function expectedHalves(palette: string[], background: string) {
	const light = resolveColors(palette, background, 'light', palette.length).colors;
	const dark = resolveColors(palette, background, 'dark', palette.length).colors;
	return light.map((hex, i) => ({ light: hex, dark: dark[i] }));
}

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

test.describe('desktop 1280 × 800: palettes (COL-01)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	for (const lang of ['en', 'id'] as const) {
		const text = TEXT[lang];

		test(`/${lang}/: 12 cards in the order of curated.ts, the checked one is pal, arrows pick the next with its background`, async ({
			page
		}) => {
			await openCreate(page, `/${lang}/create/`);
			const scope = await openRow(page, lang);
			const { cards } = parts(scope, lang);
			await expect(cards).toHaveCount(12);
			for (const [i, palette] of CURATED_PALETTES.entries()) {
				await expect(cards.nth(i)).toHaveAccessibleName(text.palettes[palette.id]);
				const fills = await cards
					.nth(i)
					.locator('rect')
					.evaluateAll((rects) => rects.map((rect) => rect.getAttribute('fill')));
				expect(fills).toEqual(palette.colors.map((color) => `#${color}`));
				await expect(cards.nth(i)).toHaveAttribute('aria-checked', i === 0 ? 'true' : 'false');
				await expect(cards.nth(i)).toHaveAttribute('tabindex', i === 0 ? '0' : '-1');
			}
			await expect(rowHead(page, lang)).toContainText(text.palettes.senja);

			await cards.nth(0).focus();
			await page.keyboard.press('ArrowRight');
			await expect(cards.nth(1)).toBeFocused();
			await expect(cards.nth(1)).toHaveAttribute('aria-checked', 'true');
			await expect(cards.nth(0)).toHaveAttribute('aria-checked', 'false');
			const fajar = CURATED_PALETTES[1];
			await expect.poll(async () => (await hashParams(page)).pal).toBe(fajar.colors.join('.'));
			// Answer 1: the curated palette brings its saved background.
			expect((await hashParams(page)).bg).toBe(fajar.background);
			await expect(rowHead(page, lang)).toContainText(text.palettes.fajar);
		});
	}

	test('Home, End, and Left wrap; picking a palette replaces a Manual background of the user (answer 1)', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { cards, manual } = parts(scope);
		await manual.click();
		await expect.poll(async () => (await hashParams(page)).bg).not.toBe('auto');
		// Malam has a saved background.
		await cards.nth(6).click();
		await expect.poll(async () => (await hashParams(page)).bg).toBe('ddd9fe');
		// So has Kelopak.
		const kelopak = CURATED_PALETTES.findIndex((palette) => palette.id === 'kelopak');
		await cards.nth(kelopak).click();
		await expect
			.poll(async () => (await hashParams(page)).bg)
			.toBe(CURATED_PALETTES[kelopak].background);
		// Laut is Auto.
		await cards.nth(2).click();
		await expect.poll(async () => (await hashParams(page)).bg).toBe('auto');
		await cards.nth(2).focus();
		await page.keyboard.press('End');
		await expect(cards.nth(11)).toHaveAttribute('aria-checked', 'true');
		await page.keyboard.press('ArrowRight');
		await expect(cards.nth(0)).toHaveAttribute('aria-checked', 'true');
		await page.keyboard.press('ArrowLeft');
		await expect(cards.nth(11)).toHaveAttribute('aria-checked', 'true');
		await page.keyboard.press('Home');
		await expect(cards.nth(0)).toBeFocused();
		await expect.poll(async () => (await hashParams(page)).pal).toBe(SENJA);
	});

	test('one slot changed through HEX reads Custom and checks no card; the background alone keeps the name', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { cards, hex, manual } = parts(scope);
		await manual.click();
		await expect.poll(async () => (await hashParams(page)).bg).not.toBe('auto');
		await expect(rowHead(page)).toContainText('Dusk');
		await expect(cards.nth(0)).toHaveAttribute('aria-checked', 'true');
		// Changing the Manual color itself keeps the name too.
		const start = (await hashParams(page)).bg;
		await parts(scope).backgroundBox.click();
		await scope.getByRole('slider', { name: en.create.color.hue, exact: true }).fill('200');
		await expect.poll(async () => (await hashParams(page)).bg).not.toBe(start);
		await expect(rowHead(page)).toContainText('Dusk');
		await expect(cards.nth(0)).toHaveAttribute('aria-checked', 'true');

		await hex.fill('#81b29b');
		await expect.poll(async () => (await palOf(page))[0]).toBe('81b29b');
		await expect(rowHead(page)).toContainText(en.create.summary.custom);
		await expect(cards.locator('[aria-checked="true"]')).toHaveCount(0);
		for (let i = 0; i < 12; i++)
			await expect(cards.nth(i)).toHaveAttribute('aria-checked', 'false');
		// With none checked the first card is the Tab stop.
		await expect(cards.nth(0)).toHaveAttribute('tabindex', '0');
	});

	test('/id/: one slot changed reads Kustom', async ({ page }) => {
		await openCreate(page, '/id/create/');
		const scope = await openRow(page, 'id');
		await parts(scope, 'id').hex.fill('#81b29b');
		await expect.poll(async () => (await palOf(page))[0]).toBe('81b29b');
		await expect(rowHead(page, 'id')).toContainText(id.create.summary.custom);
	});
});

test.describe('desktop 1280 × 800: slots (COL-03, ENG-11, MODE-02)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('slots are added up to 5 (Add goes away) and removed down to 1 (Remove aria-disabled); pal follows', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { slots, add, remove } = parts(scope);
		await expect(slots).toHaveCount(4);
		await add.click();
		await expect(slots).toHaveCount(5);
		await expect(add).toHaveCount(0);
		await expect(slots.nth(4)).toHaveAttribute('aria-pressed', 'true');
		await expect.poll(() => palOf(page)).toEqual([...SENJA.split('.'), nextSlotColor('3d405b')]);

		for (const left of [4, 3, 2, 1]) {
			await remove.click();
			await expect(slots).toHaveCount(left);
			await expect.poll(async () => (await palOf(page)).length).toBe(left);
			await expect(add).toBeVisible();
		}
		await expect(remove).toHaveAttribute('aria-disabled', 'true');
		// Still focusable, and pressing it does nothing (Playwright's click refuses aria-disabled).
		await remove.focus();
		await expect(remove).toBeFocused();
		await page.keyboard.press('Enter');
		await remove.dispatchEvent('click');
		await frames(page, 3);
		await expect(slots).toHaveCount(1);
		expect(await palOf(page)).toEqual(['81b29a']);
		// Remove takes the selected slot, and the one before it becomes selected.
		await add.click();
		await add.click();
		await expect(slots).toHaveCount(3);
		// The next change starts from the one slot, so the presses above removed nothing late.
		expect(await palOf(page)).toEqual([
			'81b29a',
			nextSlotColor('81b29a'),
			nextSlotColor(nextSlotColor('81b29a'))
		]);
		await slots.nth(1).click();
		const before = await palOf(page);
		await remove.click();
		await expect.poll(() => palOf(page)).toEqual([before[0], before[2]]);
		await expect(slots.nth(0)).toHaveAttribute('aria-pressed', 'true');
	});

	test('the light and dark half of every slot are the fills resolveColors gives, Auto and Manual', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { slots, manual } = parts(scope);
		const palette = SENJA.split('.');
		// Answer 13: one sentence says which half is which.
		await expect(scope.getByText(en.create.color.splitHint)).toBeVisible();
		expect(await slotFills(slots)).toEqual(expectedHalves(palette, 'auto'));
		await manual.click();
		await expect.poll(async () => (await hashParams(page)).bg).not.toBe('auto');
		const { bg } = await hashParams(page);
		await expect.poll(() => slotFills(slots)).toEqual(expectedHalves(palette, bg));
	});

	test('unused slots are dimmed in their fill only and their label says so (Laut with layers:3, answer 8)', async ({
		page
	}) => {
		await openCreate(page, '/en/create/', LAUT_HASH);
		const scope = await openRow(page);
		const { slots } = parts(scope);
		await expect(slots).toHaveCount(5);
		const c = en.create.color;
		for (let i = 0; i < 5; i++) {
			const key = i < 3 ? c.slot : c.slotUnused;
			await expect(slots.nth(i)).toHaveAttribute('aria-label', key.replace('{n}', String(i + 1)));
		}
		const look = await slots.evaluateAll((buttons) =>
			buttons.map((button) => ({
				fill: getComputedStyle(button.querySelector('svg')!).opacity,
				button: getComputedStyle(button).opacity,
				border: getComputedStyle(button).borderTopColor
			}))
		);
		expect(look.map(({ fill }) => fill)).toEqual(['1', '1', '1', '0.4', '0.4']);
		expect(look.every(({ button }) => button === '1')).toBe(true);
		expect(new Set(look.map(({ border }) => border)).size).toBe(1);
		await expect(slots.nth(3)).toHaveAccessibleName('Color slot 4, not used by this pattern');
	});

	// FaL, session 6 report, decision 1: a dashed edge and a sentence, so unused slots do not rest on
	// the fade alone.
	for (const scheme of ['light', 'dark', 'forced'] as const) {
		test(`${scheme}: unused slots have a dashed 2 px edge in the edge ink, and a sentence says so`, async ({
			page
		}) => {
			if (scheme === 'forced') await page.emulateMedia({ forcedColors: 'active' });
			else await page.emulateMedia({ colorScheme: scheme });
			await openCreate(page, '/en/create/', LAUT_HASH);
			const scope = await openRow(page);
			const { slots } = parts(scope);
			await expect(slots).toHaveCount(5);
			const edges = await slots.evaluateAll((buttons) =>
				buttons.map((button) => {
					const style = getComputedStyle(button);
					return {
						style: style.borderTopStyle,
						width: style.borderTopWidth,
						color: style.borderTopColor
					};
				})
			);
			expect(edges.map(({ style }) => style)).toEqual([
				'solid',
				'solid',
				'solid',
				'dashed',
				'dashed'
			]);
			expect(edges.every(({ width }) => width === '2px')).toBe(true);
			// The same ink as the used slots: color-border-strong, or CanvasText in forced colors.
			expect(new Set(edges.map(({ color }) => color)).size).toBe(1);
			if (scheme !== 'forced') {
				const ink = await page.evaluate(() =>
					getComputedStyle(document.documentElement).getPropertyValue('--color-border-strong')
				);
				const probe = await page.evaluate((value) => {
					const element = document.createElement('div');
					element.style.color = value;
					document.body.append(element);
					const color = getComputedStyle(element).color;
					element.remove();
					return color;
				}, ink.trim());
				expect(edges[0].color).toBe(probe);
			}
			const hint = scope.getByText(en.create.color.unusedHint, { exact: true });
			await expect(hint).toBeVisible();
			// Same look as the sentence above it.
			const look = (text: string) =>
				scope.getByText(text, { exact: true }).evaluate((element) => {
					const style = getComputedStyle(element);
					return [style.color, style.fontSize, style.fontWeight, style.lineHeight];
				});
			expect(await look(en.create.color.unusedHint)).toEqual(await look(en.create.color.splitHint));
		});
	}

	test('the unused-slot sentence shows only while a slot is unused, in en and id', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		let scope = await openRow(page);
		await expect(scope.getByText(en.create.color.splitHint)).toBeVisible();
		await expect(scope.getByText(en.create.color.unusedHint)).toHaveCount(0);
		// A fifth slot with Arcs at 5 layers: still all used.
		await parts(scope).add.click();
		await expect(parts(scope).slots).toHaveCount(5);
		await expect(scope.getByText(en.create.color.unusedHint)).toHaveCount(0);
		await openCreate(page, '/id/create/', LAUT_HASH);
		scope = await openRow(page, 'id');
		await expect(scope.getByText(id.create.color.unusedHint, { exact: true })).toBeVisible();
	});

	test('palette names are centered on their cards (FaL, session 6 report)', async ({ page }) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const names = await parts(scope).cards.evaluateAll((cards) =>
			cards.map((card) => {
				const name = card.querySelector('.name')!;
				const box = card.getBoundingClientRect();
				const range = document.createRange();
				range.selectNodeContents(name);
				const text = range.getBoundingClientRect();
				return {
					align: getComputedStyle(name).textAlign,
					offset: Math.abs(text.left + text.width / 2 - (box.left + box.width / 2))
				};
			})
		);
		expect(names).toHaveLength(12);
		for (const { align, offset } of names) {
			expect(align).toBe('center');
			expect(offset).toBeLessThanOrEqual(1);
		}
	});

	test('tapping a slot selects it and opens the picker; the picker box closes and opens it (answer 16)', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { slots, box, area, hex } = parts(scope);
		// Closed when the row opens (answer 5).
		await expect(box(1)).toHaveAttribute('aria-expanded', 'false');
		await expect(area).toHaveCount(0);
		await slots.nth(2).click();
		await expect(slots.nth(2)).toHaveAttribute('aria-pressed', 'true');
		await expect(box(3)).toHaveAttribute('aria-expanded', 'true');
		await expect(area).toBeVisible();
		await expect(hex).toHaveValue('#e07a5f');
		const controls = await box(3).getAttribute('aria-controls');
		expect(await page.locator(`[id="${controls}"]`).count()).toBe(1);
		await box(3).click();
		await expect(box(3)).toHaveAttribute('aria-expanded', 'false');
		await expect(area).toHaveCount(0);
		await box(3).click();
		await expect(area).toBeVisible();
		// Closing and reopening the row closes the picker again.
		await rowHead(page).click();
		await rowHead(page).click();
		await expect(box(1)).toHaveAttribute('aria-expanded', 'false');
		await expect(area).toHaveCount(0);
		// Choosing a palette closes it and selects slot 1.
		await slots.nth(1).click();
		await expect(area).toBeVisible();
		await parts(scope).cards.nth(3).click();
		await expect(area).toHaveCount(0);
		await expect(slots.nth(0)).toHaveAttribute('aria-pressed', 'true');
	});

	test('/id/: the sentence on the slot halves (answer 13)', async ({ page }) => {
		await openCreate(page, '/id/create/');
		const scope = await openRow(page, 'id');
		await expect(scope.getByText(id.create.color.splitHint)).toBeVisible();
	});

	test('Esc in the picker closes it and focus goes back to the picker box', async ({ page }) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { slots, box, area } = parts(scope);
		await slots.nth(0).click();
		await area.focus();
		await page.keyboard.press('Escape');
		await expect(area).toHaveCount(0);
		await expect(box(1)).toBeFocused();
		await expect(rowHead(page)).toHaveAttribute('aria-expanded', 'true');
	});
});

test.describe('desktop 1280 × 800: HEX field (answer 4)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('the invalid line shows on blur and on Enter, typing is kept, and it goes as soon as the value is valid', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { hex, hexAlert, slots } = parts(scope);
		const alert = scope.getByRole('alert');
		await expect(alert).toHaveCount(1);
		await expect(hex).toHaveValue('#81b29a');

		await hex.fill('#81b29');
		await expect(hexAlert).toHaveCount(0);
		await expect(hex).not.toHaveAttribute('aria-invalid');
		await page.keyboard.press('Tab');
		await expect(hexAlert).toBeVisible();
		await expect(hexAlert.locator('svg')).toHaveCount(1);
		await expect(hex).toHaveAttribute('aria-invalid', 'true');
		const alertId = await alert.getAttribute('id');
		await expect(hex).toHaveAttribute('aria-describedby', alertId!);
		await expect(hex).toHaveValue('#81b29');
		expect((await palOf(page))[0]).toBe('81b29a');
		// The slot keeps its color until the text is valid.
		expect((await slotFills(slots))[0].light).toBe(
			expectedHalves(SENJA.split('.'), 'auto')[0].light
		);

		await hex.click();
		await page.keyboard.press('End');
		await page.keyboard.type('f');
		await expect(hex).toHaveValue('#81b29f');
		await expect(hexAlert).toHaveCount(0);
		await expect(hex).not.toHaveAttribute('aria-invalid');
		await expect.poll(async () => (await palOf(page))[0]).toBe('81b29f');

		await hex.fill('zzzzzz');
		await expect(hexAlert).toHaveCount(0);
		await page.keyboard.press('Enter');
		await expect(hexAlert).toBeVisible();
		await expect(hex).toHaveValue('zzzzzz');
		await expect(hex).toBeFocused();

		// Without # and in capitals: stored lowercase, shown with # after leaving the field.
		await hex.fill('E07A5F');
		await expect(hexAlert).toHaveCount(0);
		await expect.poll(async () => (await palOf(page))[0]).toBe('e07a5f');
		await page.keyboard.press('Tab');
		await expect(hex).toHaveValue('#e07a5f');
	});

	test('Indonesian text of the invalid line', async ({ page }) => {
		await openCreate(page, '/id/create/');
		const scope = await openRow(page, 'id');
		const { hex, hexAlert } = parts(scope, 'id');
		await hex.fill('81b2');
		await page.keyboard.press('Enter');
		await expect(hexAlert).toHaveText(id.create.color.hexInvalid);
	});
});

test.describe('desktop 1280 × 800: background and the warning (COL-05)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('Manual starts at the Auto background shown and shows the Background hue box (answer 10)', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { auto, manual, backgroundBox, modes } = parts(scope);
		await expect(auto).toHaveAttribute('aria-checked', 'true');
		await expect(backgroundBox).toHaveCount(0);
		await auto.focus();
		await page.keyboard.press('ArrowRight');
		await expect(manual).toHaveAttribute('aria-checked', 'true');
		await expect(manual).toBeFocused();
		await expect.poll(async () => (await hashParams(page)).bg).toBe(manualStart(SENJA.split('.')));
		await expect(backgroundBox).toBeVisible();
		await expect(backgroundBox).toHaveAttribute('aria-expanded', 'false');
		const fill = await backgroundBox.locator('rect').getAttribute('fill');
		expect(fill).toBe(
			resolveColors(SENJA.split('.'), manualStart(SENJA.split('.')), 'light', 5).background
		);
		await backgroundBox.click();
		await expect(backgroundBox).toHaveAttribute('aria-expanded', 'true');
		await expect(scope.getByRole('slider', { name: en.create.color.saturation })).toBeVisible();
		// Labels at weight 400, like the Pattern panel's slider labels (FaL, session 6 report).
		for (const label of [en.create.color.hue, en.create.color.saturation]) {
			await expect(scope.locator('label', { hasText: new RegExp(`^${label}$`) })).toHaveCSS(
				'font-weight',
				'400'
			);
		}
		// Answer 5: the background picker has no 2-D area and no HEX field of its own.
		await expect(parts(scope).area).toHaveCount(0);
		await expect(parts(scope).hex).toHaveCount(1);
		await modes.getByRole('radio', { name: 'Auto' }).click();
		await expect.poll(async () => (await hashParams(page)).bg).toBe('auto');
		await expect(backgroundBox).toHaveCount(0);
	});

	test('a too-similar link shows the warning with icon and text, in Manual; it goes once the background changes', async ({
		page
	}) => {
		await openCreate(page, '/en/create/', SIMILAR_HASH);
		const scope = await openRow(page);
		const { warning, backgroundBox, manual } = parts(scope);
		await expect(manual).toHaveAttribute('aria-checked', 'true');
		await expect(warning).toBeVisible();
		await expect(warning).toContainText(en.create.color.similarTitle);
		await expect(warning).toContainText(en.create.color.similarBody);
		await expect(warning.locator('svg')).toHaveCount(1);
		// The invalid HEX line shows at the same time as the warning (answer 4).
		const { hex, hexAlert } = parts(scope);
		await hex.fill('12');
		await page.keyboard.press('Enter');
		await expect(hexAlert).toBeVisible();
		await expect(warning).toBeVisible();
		await hex.fill('c5e2fd');
		await expect(hexAlert).toHaveCount(0);
		await backgroundBox.click();
		await scope.getByRole('slider', { name: 'Hue', exact: true }).fill('120');
		await expect.poll(async () => (await hashParams(page)).bg).not.toBe('c5e2fd');
		await expect(warning).toHaveCount(0);
		// The container stays, only its content goes (answer 3).
		await expect(scope.getByRole('status')).toHaveCount(1);
		const { pal, bg } = await hashParams(page);
		expect(resolveColors(pal.split('.'), bg, 'light', 3).tooSimilar).toBe(false);
	});

	test('the warning shows in Auto too (answer 2), and goes when a slot changes', async ({
		page
	}) => {
		await openCreate(
			page,
			'/en/create/',
			'v=1&p=arcs&s=7&pal=f4efe6&bg=auto&m=pair&d=ios-63&x=layers:3'
		);
		expect(resolveColors(['f4efe6'], 'auto', 'light', 3).tooSimilar).toBe(true);
		const scope = await openRow(page);
		const { warning, auto, hex } = parts(scope);
		await expect(auto).toHaveAttribute('aria-checked', 'true');
		await expect(warning).toBeVisible();
		await hex.fill('#3d405b');
		await expect(warning).toHaveCount(0);
	});

	test('Indonesian text of the warning', async ({ page }) => {
		await openCreate(page, '/id/create/', SIMILAR_HASH);
		const scope = await openRow(page, 'id');
		const { warning } = parts(scope, 'id');
		await expect(warning).toContainText(id.create.color.similarTitle);
		await expect(warning).toContainText(id.create.color.similarBody);
	});
});

test.describe('desktop 1280 × 800: Shuffle palette and Harmony (COL-02, answer 12)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test.beforeEach(async ({ page }) => {
		// Math.random as the page sees it, fed from a queue the test fills, so the palette can be
		// computed here with the same numbers.
		await page.addInitScript(() => {
			const original = Math.random;
			window.__randomQueue = [];
			Math.random = () => window.__randomQueue.shift() ?? original();
		});
	});

	const NUMBERS = Array.from({ length: 200 }, (_, i) => (((i * 0.618034 + 0.137) % 1) + 1) % 1);
	const queued = () => {
		let i = 0;
		return () => NUMBERS[i++];
	};
	/** How many numbers harmonyPalette takes for this harmony and slot count. */
	const used = (harmony: Parameters<typeof harmonyPalette>[0], slots: number) => {
		let i = 0;
		harmonyPalette(harmony, slots, () => NUMBERS[i++]);
		return i;
	};
	/** Fails clearly when the page took other numbers from Math.random than harmonyPalette did. */
	const expectQueueLeft = async (page: Page, left: number) =>
		expect(await page.evaluate(() => window.__randomQueue.length)).toBe(left);

	test('same slot count, pal changes, bg and s do not', async ({ page }) => {
		await openCreate(page, '/en/create/', EXAMPLE_HASH.replace('bg=auto', 'bg=f4efe6'));
		const scope = await openRow(page);
		const { shuffle, slots } = parts(scope);
		const before = await hashParams(page);
		await page.evaluate((numbers) => (window.__randomQueue = numbers), NUMBERS);
		await shuffle.click();
		await expect.poll(async () => (await hashParams(page)).pal).not.toBe(before.pal);
		const after = await hashParams(page);
		await expectQueueLeft(page, NUMBERS.length - used('analog', 4));
		expect(after.pal.split('.')).toEqual(harmonyPalette('analog', 4, queued()));
		expect(after.bg).toBe('f4efe6');
		expect(after.s).toBe(before.s);
		expect({ ...after, pal: before.pal }).toEqual(before);
		await expect(slots).toHaveCount(4);
		await expect(rowHead(page)).toContainText(en.create.summary.custom);
	});

	test('the Harmony list works with the keyboard (Enter, arrows, Esc) and the choice takes effect', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { harmony, harmonyList, shuffle } = parts(scope);
		const c = en.create.color;
		await expect(harmony).toHaveAccessibleName(c.harmony.replace('{value}', c.analog));
		await expect(harmony).toHaveAttribute('aria-expanded', 'false');
		await harmony.focus();
		await page.keyboard.press('Enter');
		await expect(harmonyList).toBeVisible();
		await expect(harmony).toHaveAttribute('aria-expanded', 'true');
		const options = harmonyList.getByRole('option');
		await expect(options).toHaveText([c.analog, c.complementary, c.triadic]);
		await expect(options.nth(0)).toBeFocused();
		await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
		await page.keyboard.press('ArrowDown');
		await expect(options.nth(1)).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(harmonyList).toHaveCount(0);
		await expect(harmony).toBeFocused();
		await expect(harmony).toHaveAccessibleName(c.harmony.replace('{value}', c.complementary));
		// Arrow on the button opens it; Esc closes it without a change and focus returns.
		await page.keyboard.press('ArrowDown');
		await expect(harmonyList).toBeVisible();
		await page.keyboard.press('End');
		await expect(options.nth(2)).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(harmonyList).toHaveCount(0);
		await expect(harmony).toBeFocused();
		await expect(harmony).toHaveAccessibleName(c.harmony.replace('{value}', c.complementary));
		await expect(rowHead(page)).toHaveAttribute('aria-expanded', 'true');

		await page.evaluate((numbers) => (window.__randomQueue = numbers), NUMBERS);
		await shuffle.click();
		await expect.poll(() => palOf(page)).toEqual(harmonyPalette('complementary', 4, queued()));
		await expectQueueLeft(page, NUMBERS.length - used('complementary', 4));
		expect(harmonyPalette('complementary', 4, queued())).not.toEqual(
			harmonyPalette('analog', 4, queued())
		);
	});

	test('the harmony is kept after closing and reopening the row, and is not in the link (answer 12)', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		let scope = await openRow(page);
		const c = en.create.color;
		await parts(scope).harmony.click();
		await parts(scope).harmonyList.getByRole('option', { name: c.triadic }).click();
		await expect(parts(scope).harmony).toHaveAccessibleName(
			c.harmony.replace('{value}', c.triadic)
		);
		await rowHead(page).click();
		await expect(parts(scope).harmony).toHaveCount(0);
		await panel(page).getByRole('heading', { level: 2 }).getByRole('button').nth(1).click();
		scope = await openRow(page);
		await expect(parts(scope).harmony).toHaveAccessibleName(
			c.harmony.replace('{value}', c.triadic)
		);
		const params = await hashParams(page);
		expect(Object.keys(params).every((key) => LINK_KEYS.includes(key))).toBe(true);
		expect(await page.evaluate(() => location.hash)).not.toMatch(/triad|harmon/i);
		// Also kept when the panel becomes the sheet.
		await page.setViewportSize({ width: 390, height: 844 });
		const sheet = await openSheet(page);
		await expect(parts(sheet).harmony).toHaveAccessibleName(
			c.harmony.replace('{value}', c.triadic)
		);
	});
});

test.describe('desktop 1280 × 800: R and the picker (PAT-04, COL-03, ENG-07)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('R in the HEX field types "r" and keeps s; R on a slot or the picker area shuffles', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { hex, slots, area } = parts(scope);
		const seed = (await hashParams(page)).s;
		const pal = (await hashParams(page)).pal;
		await hex.fill('');
		await page.keyboard.press('r');
		await expect(hex).toHaveValue('r');
		await page.keyboard.press('Tab');
		await expect(parts(scope).hexAlert).toBeVisible();
		expect((await hashParams(page)).pal).toBe(pal);
		// Then a change that writes the hash: s is still the seed it had before the r.
		const fajar = CURATED_PALETTES[1].colors.join('.');
		await parts(scope).cards.nth(1).click();
		await expect.poll(async () => (await hashParams(page)).pal).toBe(fajar);
		expect((await hashParams(page)).s).toBe(seed);

		await slots.nth(1).focus();
		await page.keyboard.press('r');
		await expect.poll(async () => (await hashParams(page)).s).not.toBe(seed);

		await slots.nth(1).click();
		const next = (await hashParams(page)).s;
		await area.focus();
		await page.keyboard.press('r');
		await expect.poll(async () => (await hashParams(page)).s).not.toBe(next);
	});

	test('arrows on the area and the hue strip change the slot, the HEX field, pal, and aria-valuetext; so does a mouse drag', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { slots, area, hue, hex } = parts(scope);
		await slots.nth(0).click();
		const valuetext = await area.getAttribute('aria-valuetext');
		expect(valuetext).toMatch(/^Saturation \d+%, brightness \d+%$/);

		const expectSlot = async (previous: string) => {
			await expect.poll(async () => (await palOf(page))[0]).not.toBe(previous);
			const now = (await palOf(page))[0];
			await expect(hex).toHaveValue(`#${now}`);
			const fills = await slotFills(slots);
			expect(fills[0]).toEqual(expectedHalves(await palOf(page), 'auto')[0]);
			return now;
		};

		await area.focus();
		await page.keyboard.press('Shift+ArrowLeft');
		let color = await expectSlot('81b29a');
		await expect(area).not.toHaveAttribute('aria-valuetext', valuetext!);
		const valueAfterLeft = await area.getAttribute('aria-valuetext');
		await page.keyboard.press('Shift+ArrowUp');
		color = await expectSlot(color);
		await expect(area).not.toHaveAttribute('aria-valuetext', valueAfterLeft!);

		const hueText = await hue.getAttribute('aria-valuetext');
		await hue.focus();
		for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
		color = await expectSlot(color);
		await expect(hue).not.toHaveAttribute('aria-valuetext', hueText!);

		const box = (await area.boundingBox())!;
		await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.6, { steps: 8 });
		await page.mouse.up();
		await expectSlot(color);
		await expect(area).toHaveAttribute(
			'aria-valuetext',
			/^Saturation (7[5-9]|8[0-5])%, brightness (3[5-9]|4[0-5])%$/
		);
	});

	test('a fast drag on the area renders no more often than the frames it took (ENG-07)', async ({
		page
	}) => {
		// Counted here: the falette:render entries are cleared every 200 renders (frame-scheduler.ts).
		await page.addInitScript(() => {
			window.__renders = 0;
			window.__frames = 0;
			window.__moves = 0;
			window.__pointerId = 0;
			window.__hashWrites = 0;
			// Counts the address-bar writes that change the hash (answer 14).
			const replace = history.replaceState.bind(history);
			history.replaceState = (...args: Parameters<History['replaceState']>) => {
				const hash = location.hash;
				replace(...args);
				if (location.hash !== hash) window.__hashWrites += 1;
			};
			addEventListener('pointerdown', (event) => (window.__pointerId = event.pointerId), true);
			addEventListener('pointermove', () => (window.__moves += 1), true);
			new PerformanceObserver((list) => {
				window.__renders += list.getEntriesByName('falette:render').length;
			}).observe({ type: 'measure' });
			const tick = () => {
				window.__frames += 1;
				requestAnimationFrame(tick);
			};
			requestAnimationFrame(tick);
		});
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { slots, area } = parts(scope);
		await slots.nth(0).click();
		await frames(page, 3);
		const box = (await area.boundingBox())!;
		const counters = () =>
			page.evaluate(() => ({
				renders: window.__renders,
				frames: window.__frames,
				moves: window.__moves,
				hashWrites: window.__hashWrites,
				time: performance.now()
			}));
		const pal = (await hashParams(page)).pal;
		const before = await counters();
		// A real press, so the area captures the mouse pointer.
		await page.mouse.move(box.x + 2, box.y + 2);
		await page.mouse.down();
		// Faster than any screen: ten moves in every frame for 30 frames. Chromium sends at most one
		// mouse move a frame through page.mouse, so the moves are dispatched from inside the page with
		// the id of the pointer that is pressed.
		await area.evaluate(
			(element) =>
				new Promise<void>((resolve) => {
					const rect = element.getBoundingClientRect();
					let frame = 0;
					const step = () => {
						for (let i = 0; i < 10; i++) {
							const t = (frame * 10 + i) / 300;
							element.dispatchEvent(
								new PointerEvent('pointermove', {
									pointerId: window.__pointerId,
									pointerType: 'mouse',
									bubbles: true,
									clientX: rect.left + 2 + t * (rect.width - 4),
									clientY: rect.top + 2 + ((frame + i) % 2) * t * (rect.height - 4)
								})
							);
						}
						frame += 1;
						if (frame < 30) requestAnimationFrame(step);
						else resolve();
					};
					requestAnimationFrame(step);
				})
		);
		await page.mouse.up();
		await expect.poll(async () => (await hashParams(page)).pal).not.toBe(pal);
		await frames(page, 3);
		const after = await counters();
		const renders = after.renders - before.renders;
		const elapsed = after.frames - before.frames;
		const moves = after.moves - before.moves;
		const hashWrites = after.hashWrites - before.hashWrites;
		test.info().annotations.push({
			type: 'renders / frames / pointer moves / hash writes',
			description: `${renders} / ${elapsed} / ${moves} / ${hashWrites}`
		});
		expect(moves).toBeGreaterThan(elapsed * 2);
		expect(renders).toBeGreaterThan(1);
		expect(renders).toBeLessThanOrEqual(elapsed + 1);
		// Answer 14: while dragging the hash is written at most every LIVE_WRITE_INTERVAL, and letting
		// go writes the last value at once.
		const duration = after.time - before.time;
		expect(hashWrites).toBeGreaterThan(0);
		expect(hashWrites).toBeLessThanOrEqual(Math.floor(duration / LIVE_WRITE_INTERVAL) + 2);
	});
});

test.describe('desktop sizes (FaL: 1440 × 900 and the short 1280 × 800)', () => {
	for (const [width, height, gap] of [
		[1440, 900, '16px'],
		[1280, 800, '12px']
	] as const) {
		test(`${width} × ${height}: the Color row fits the panel, gap ${gap}, no page scroll, the action bar in view`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page, '/en/create/');
			const scope = await openRow(page);
			const { palettes, slots, shuffle } = parts(scope);
			const bodyGap = await palettes.evaluate(
				(list) => getComputedStyle(list.parentElement!).rowGap
			);
			expect(bodyGap).toBe(gap);
			await slots.nth(0).click();
			const scrolls = await page.evaluate(() => {
				const root = document.scrollingElement!;
				return { x: root.scrollWidth > root.clientWidth, y: root.scrollHeight > root.clientHeight };
			});
			expect(scrolls).toEqual({ x: false, y: false });
			await expect(page.getByRole('button', { name: 'Shuffle', exact: true })).toBeInViewport({
				ratio: 1
			});
			await expect(page.getByRole('button', { name: 'Download PNG' })).toBeInViewport({ ratio: 1 });
			// Slots share the row equally; 48 px high.
			const sizes = await slots.evaluateAll((buttons) =>
				buttons.map((button) => button.getBoundingClientRect())
			);
			expect(new Set(sizes.map(({ width }) => Math.round(width))).size).toBe(1);
			expect(sizes.every(({ height }) => height === 48)).toBe(true);
			const shuffleSize = await shuffle.evaluate((button) => getComputedStyle(button).fontSize);
			expect(shuffleSize).toBe('14px');
		});
	}
});

test.describe('below 1024 px: the Color sheet (PRD 8.1, B6)', () => {
	for (const [width, height] of [
		[390, 844],
		[800, 1000]
	] as const) {
		test(`${width} × ${height}: the Color card opens the sheet with the same panel`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page, '/en/create/');
			const sheet = await openSheet(page);
			const { cards, slots, harmony, shuffle, modes, hex } = parts(sheet);
			await expect(cards).toHaveCount(12);
			await expect(cards.nth(0)).toHaveAttribute('aria-checked', 'true');
			await expect(slots).toHaveCount(4);
			await expect(harmony).toBeVisible();
			await expect(modes).toBeVisible();
			// 16 px below 1024 px, so iOS does not zoom.
			for (const control of [hex, harmony, shuffle]) {
				expect(await control.evaluate((element) => getComputedStyle(element).fontSize)).toBe(
					'16px'
				);
			}
			await cards.nth(1).click();
			await expect.poll(async () => (await hashParams(page)).bg).toBe('c5e2fd');
			await expect(sheet).toBeVisible();
		});
	}

	for (const [width, height] of SHEET_SIZES) {
		test.describe(`${width} × ${height}`, () => {
			test.use({ viewport: { width, height } });

			test('Esc in the picker and in the Harmony list closes only that; the sheet stays open (B6)', async ({
				page
			}) => {
				await openCreate(page, '/en/create/');
				const sheet = await openSheet(page);
				const { slots, area, box, harmony, harmonyList } = parts(sheet);
				await slots.nth(1).click();
				await area.focus();
				await page.keyboard.press('Escape');
				await expect(area).toHaveCount(0);
				await expect(box(2)).toBeFocused();
				await expect(sheet).toBeVisible();

				await slots.nth(1).click();
				await parts(sheet).hue.focus();
				await page.keyboard.press('Escape');
				await expect(area).toHaveCount(0);
				await expect(sheet).toBeVisible();

				await harmony.click();
				await expect(harmonyList).toBeVisible();
				await page.keyboard.press('Escape');
				await expect(harmonyList).toHaveCount(0);
				await expect(harmony).toBeFocused();
				await expect(sheet).toBeVisible();

				await parts(sheet).manual.click();
				await parts(sheet).backgroundBox.click();
				await sheet.getByRole('slider', { name: en.create.color.saturation }).focus();
				await page.keyboard.press('Escape');
				await expect(sheet.getByRole('slider', { name: en.create.color.saturation })).toHaveCount(
					0
				);
				await expect(parts(sheet).backgroundBox).toBeFocused();
				await expect(sheet).toBeVisible();

				// Esc with nothing else open still closes the sheet.
				await page.keyboard.press('Escape');
				await expect(sheet).toBeHidden();
			});
		});
	}
});

for (const [width, height] of SHEET_SIZES) {
	test.describe(`on-screen keyboard at ${width} × ${height} (PRD 8.1, answer 7)`, () => {
		test.use({ viewport: { width, height } });

		test.beforeEach(async ({ page }) => {
			// A visualViewport the test can shrink, as an on-screen keyboard does.
			await page.addInitScript(() => {
				const fake = new EventTarget();
				let height: number | null = null;
				Object.defineProperties(fake, {
					height: { get: () => height ?? window.innerHeight },
					width: { get: () => window.innerWidth },
					scale: { get: () => 1 },
					offsetTop: { get: () => 0 },
					offsetLeft: { get: () => 0 },
					pageTop: { get: () => window.scrollY },
					pageLeft: { get: () => window.scrollX }
				});
				Object.defineProperty(window, 'visualViewport', { configurable: true, get: () => fake });
				window.__setViewportHeight = (next) => {
					height = next;
					fake.dispatchEvent(new Event('resize'));
				};
			});
		});

		const imageHeight = (page: Page) =>
			page
				.locator(`${PREVIEW} figure img`)
				.first()
				.evaluate((img) => img.getBoundingClientRect().height);

		test('focus in the HEX field with a shrunk viewport hides the action bar and shrinks the preview; leaving the field brings them back', async ({
			page
		}) => {
			await openCreate(page, '/en/create/');
			const sheet = await openSheet(page);
			const { hex, remove } = parts(sheet);
			const download = page.getByRole('button', { name: 'Download PNG' });
			const before = await imageHeight(page);

			await hex.click();
			await expect(hex).toBeFocused();
			// Focus alone, without the viewport shrinking, changes nothing.
			await frames(page, 3);
			await expect(download).toBeVisible();
			await expect(page.locator('main[data-typing]')).toHaveCount(0);

			await page.evaluate((h) => window.__setViewportHeight(h - 320), height);
			await expect(page.locator('main[data-typing]')).toHaveCount(1);
			await expect(download).toBeHidden();
			await expect(page.getByRole('button', { name: 'Shuffle', exact: true })).toBeHidden();
			await expect.poll(() => imageHeight(page)).toBeLessThan(before);
			await expect(hex).toBeFocused();
			await expect(sheet).toBeVisible();
			await expect(hex).toBeInViewport();

			// Tab moves on to Remove, which opens no keyboard.
			await page.keyboard.press('Tab');
			await expect(remove).toBeFocused();
			await expect(page.locator('main[data-typing]')).toHaveCount(0);
			await expect(download).toBeVisible();
			await expect
				.poll(async () => Math.abs((await imageHeight(page)) - before))
				.toBeLessThanOrEqual(1);
		});

		test('a shrunk viewport without focus in a text field hides nothing', async ({ page }) => {
			await openCreate(page, '/en/create/');
			const sheet = await openSheet(page);
			const { slots, area } = parts(sheet);
			const download = page.getByRole('button', { name: 'Download PNG' });
			await slots.nth(0).click();
			await area.focus();
			await page.evaluate((h) => window.__setViewportHeight(h - 320), height);
			await frames(page, 3);
			await expect(page.locator('main[data-typing]')).toHaveCount(0);
			await expect(download).toBeVisible();
			// A small shrink (the URL bar) with focus in text does not count either.
			await parts(sheet).hex.click();
			await page.evaluate((h) => window.__setViewportHeight(h - 100), height);
			await frames(page, 3);
			await expect(page.locator('main[data-typing]')).toHaveCount(0);
			await expect(download).toBeVisible();
		});
	});
}

test.describe('every width, both themes, both languages, axe (NFR Aksesibilitas)', () => {
	for (const [width, height] of [
		[360, 640],
		[390, 844],
		[800, 1000],
		[1280, 800],
		[2560, 1440]
	] as const) {
		test(`${width} px: no sideways scroll with Color open, the slot picker open, and Manual with its picker`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page, '/en/create/');
			const scope = width >= 1024 ? await openRow(page) : await openSheet(page);
			const { slots, manual, backgroundBox, add } = parts(scope);
			expect(await scrollsX(page)).toBe(false);
			await add.click();
			await slots.nth(0).click();
			expect(await scrollsX(page)).toBe(false);
			await manual.click();
			await backgroundBox.click();
			expect(await scrollsX(page)).toBe(false);
			// Nothing inside the panel is wider than it either.
			const overflow = await parts(scope).palettes.evaluate((list) => {
				const body = list.parentElement!;
				return body.scrollWidth > body.clientWidth;
			});
			expect(overflow).toBe(false);
		});
	}

	for (const scheme of ['light', 'dark'] as const) {
		for (const lang of ['en', 'id'] as const) {
			test(`${scheme}, /${lang}/: axe passes with the Color row open (picker, invalid HEX, warning) and with the sheet open`, async ({
				page
			}) => {
				await page.emulateMedia({ colorScheme: scheme });
				await page.setViewportSize({ width: 1280, height: 800 });
				await openCreate(page, `/${lang}/create/`, SIMILAR_HASH);
				await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
				let scope = await openRow(page, lang);
				let p = parts(scope, lang);
				await expect(p.warning).toBeVisible();
				await p.slots.nth(0).click();
				await expect(p.area).toBeVisible();
				await p.hex.fill('12');
				await page.keyboard.press('Enter');
				await expect(p.hexAlert).toBeVisible();
				let results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
				expect(results.violations).toEqual([]);
				await p.harmony.click();
				await expect(p.harmonyList).toBeVisible();
				results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
				expect(results.violations).toEqual([]);
				await page.keyboard.press('Escape');

				await page.setViewportSize({ width: 390, height: 844 });
				scope = await openSheet(page, lang);
				p = parts(scope, lang);
				await p.backgroundBox.click();
				await expect(
					scope.getByRole('slider', { name: TEXT[lang].create.color.saturation })
				).toBeVisible();
				results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
				expect(results.violations).toEqual([]);
			});
		}
	}

	test('forced colors: slots, picker box, area, strip, and palette strips keep their colors', async ({
		page,
		browserName
	}) => {
		await page.emulateMedia({ forcedColors: 'active' });
		await page.setViewportSize({ width: 1280, height: 800 });
		await openCreate(page, '/en/create/');
		const scope = await openRow(page);
		const { slots, area, box, cards } = parts(scope);
		await slots.nth(0).click();
		const adjust = (locator: Locator) =>
			locator.evaluate((element) =>
				getComputedStyle(element).getPropertyValue('forced-color-adjust')
			);
		// Only in browsers that know the property.
		const known = await page.evaluate(() => CSS.supports('forced-color-adjust', 'none'));
		test
			.info()
			.annotations.push({ type: 'forced-color-adjust supported', description: String(known) });
		// Chromium knows it, so there the early return cannot hide a regression.
		if (browserName === 'chromium') expect(known).toBe(true);
		if (!known) return;
		expect(await adjust(slots.nth(0))).toBe('none');
		expect(await adjust(box(1))).toBe('none');
		expect(await adjust(area)).toBe('none');
		expect(
			await adjust(scope.getByRole('slider', { name: 'Hue', exact: true }).locator('..'))
		).toBe('none');
		expect(await adjust(cards.nth(0).locator('svg'))).toBe('none');
	});
});

test.describe('CSP (T2)', () => {
	/**
	 * Every element inside `scope` that carries a style, as its role and the properties it sets. The
	 * Color content renders only once the row opens, so the prerendered HTML cannot show it. The one
	 * expected entry is the picker area, whose pointer position is set through
	 * `element.style.setProperty` from script (plan, "Picker"), which CSP allows.
	 */
	const styled = (scope: Locator) =>
		scope.locator('[style]').evaluateAll((elements) =>
			elements.map((element) => ({
				role: element.getAttribute('role'),
				properties: Array.from((element as HTMLElement).style).sort()
			}))
		);
	const AREA_STYLE = { role: 'slider', properties: ['--x', '--y'] };

	for (const lang of ['en', 'id'] as const) {
		test(`/${lang}/create/ prerendered HTML has no style attribute, and using the panel reports no CSP violation`, async ({
			page,
			request
		}) => {
			expect(await (await request.get(`/${lang}/create/`)).text()).not.toMatch(/\sstyle=/);
			await page.setViewportSize({ width: 1280, height: 800 });
			await openCreate(page, `/${lang}/create/`);
			const scope = await openRow(page, lang);
			const p = parts(scope, lang);
			// The cspViolations fixture fails the test on any violation while this runs.
			await p.slots.nth(0).click();
			await p.area.focus();
			await page.keyboard.press('ArrowLeft');
			await p.manual.click();
			await p.backgroundBox.click();
			await p.add.click();
			await expect(p.slots).toHaveCount(5);
			// The Color content renders only once the row opens, so the live DOM is checked too.
			const saturation = TEXT[lang].create.color.saturation;
			await expect(p.area).toBeVisible();
			await expect(scope.getByRole('slider', { name: saturation, exact: true })).toBeVisible();
			expect(await styled(scope)).toEqual([AREA_STYLE]);

			await page.setViewportSize({ width: 390, height: 844 });
			const sheet = await openSheet(page, lang);
			const q = parts(sheet, lang);
			await q.slots.nth(0).click();
			await expect(q.area).toBeVisible();
			await q.backgroundBox.click();
			await expect(sheet.getByRole('slider', { name: saturation, exact: true })).toBeVisible();
			expect(await styled(sheet)).toEqual([AREA_STYLE]);
		});
	}
});
