import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import en from '../src/lib/i18n/en.json' with { type: 'json' };
import id from '../src/lib/i18n/id.json' with { type: 'json' };
import { expect, test } from './helpers/site';

// Browser tests of the Create layout, Shuffle, and the sheet (PRD 8.1, PAT-04, NFR Aksesibilitas),
// written from docs/laporan/fase-1b/04-tata-letak-create/rencana.md.

const PREVIEW = 'section[aria-label="Preview"]';
const EXAMPLE_HASH =
	'v=1&p=arcs&s=42&pal=81b29a.f2cc8f.e07a5f.3d405b&bg=auto&m=pair&d=ios-63&x=layers:5,curve:0.6,focus:0.5';
const SECTIONS = ['device', 'pattern', 'color', 'mode', 'export'] as const;
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function hashParams(page: Page): Promise<Record<string, string>> {
	const hash = await page.evaluate(() => location.hash);
	return Object.fromEntries(new URLSearchParams(hash.slice(1)));
}

/** Opens Create and waits until both wallpapers show and the hash holds the whole design. */
async function openCreate(page: Page, path: string, hash = EXAMPLE_HASH) {
	await page.goto(`${path}#${hash}`);
	await expect(page.locator(`${PREVIEW} figure img`)).toHaveCount(2);
	await expect.poll(async () => 'x' in (await hashParams(page))).toBe(true);
}

const panel = (page: Page, lang: 'en' | 'id' = 'en') =>
	page.getByRole('complementary', { name: (lang === 'en' ? en : id).create.panel.label });

/** True when the page scrolls in either direction. */
const pageScrolls = (page: Page) =>
	page.evaluate(() => {
		const root = document.scrollingElement!;
		return {
			x: root.scrollWidth > root.clientWidth,
			y: root.scrollHeight > root.clientHeight
		};
	});

/** True when the element lies fully inside the viewport. */
const inView = (page: Page, selector: string) =>
	page.locator(selector).evaluate((element) => {
		const box = element.getBoundingClientRect();
		return box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth;
	});

test.describe('desktop panel (PRD 8.1, AccordionRow)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	for (const lang of ['en', 'id'] as const) {
		const text = (lang === 'en' ? en : id).create;

		test(`/${lang}/: five rows in order, Pattern open, the summaries of the design`, async ({
			page
		}) => {
			await openCreate(page, `/${lang}/create/`);
			const heads = panel(page, lang).getByRole('heading', { level: 2 }).getByRole('button');
			await expect(heads).toHaveCount(5);
			const titles = SECTIONS.map((section) => text.section[section]);
			for (const [i, title] of titles.entries()) {
				await expect(heads.nth(i)).toContainText(title);
				await expect(heads.nth(i)).toHaveAttribute(
					'aria-expanded',
					SECTIONS[i] === 'pattern' ? 'true' : 'false'
				);
			}
			await expect(heads.nth(0)).toContainText('iPhone');
			await expect(heads.nth(1)).toContainText('Arcs');
			await expect(heads.nth(2)).toContainText(lang === 'en' ? 'Dusk' : 'Senja');
			await expect(heads.nth(3)).toContainText(text.summary.view.pair);
			await expect(heads.nth(4)).toContainText(`PNG, ${text.summary.variant.light}`);
		});
	}

	test('opening a row closes the others, and the open row closes when pressed again (B13)', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const heads = panel(page).getByRole('heading', { level: 2 }).getByRole('button');
		await heads.nth(2).click();
		await expect(heads.nth(2)).toHaveAttribute('aria-expanded', 'true');
		await expect(heads.nth(1)).toHaveAttribute('aria-expanded', 'false');
		await heads.nth(2).click();
		for (let i = 0; i < 5; i++)
			await expect(heads.nth(i)).toHaveAttribute('aria-expanded', 'false');
		await heads.nth(4).focus();
		await page.keyboard.press('Enter');
		await expect(heads.nth(4)).toHaveAttribute('aria-expanded', 'true');
	});

	test('a size that is no preset reads width × height, a changed palette reads Custom', async ({
		page
	}) => {
		await openCreate(
			page,
			'/en/create/',
			'p=hills&s=3&pal=81b29a.f2cc8f.e07a5f.3d405c&w=1000&h=1000'
		);
		const heads = panel(page).getByRole('heading', { level: 2 }).getByRole('button');
		await expect(heads.nth(0)).toContainText('1000 × 1000');
		await expect(heads.nth(1)).toContainText('Hills');
		await expect(heads.nth(2)).toContainText('Custom');
	});

	for (const [width, height] of [
		[1280, 800],
		[1024, 640],
		[2560, 1440]
	] as const) {
		test(`${width} × ${height}: one screen high, no page scroll, the action bar in view`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page, '/en/create/');
			expect(await pageScrolls(page)).toEqual({ x: false, y: false });
			const shuffle = page.getByRole('button', { name: 'Shuffle' });
			const download = page.getByRole('button', { name: 'Download PNG' });
			await expect(shuffle).toBeInViewport({ ratio: 1 });
			await expect(download).toBeInViewport({ ratio: 1 });
			// The panel is 380 px wide, the stage and the panel equally high.
			const sizes = await page.evaluate(() => {
				const aside = document.querySelector('main aside')!.getBoundingClientRect();
				const stage = document.querySelector('section[aria-label="Preview"] > *')!;
				const box = stage.getBoundingClientRect();
				return { panel: aside.width, panelHeight: aside.height, stageHeight: box.height };
			});
			expect(sizes.panel).toBe(380);
			expect(Math.abs(sizes.panelHeight - sizes.stageHeight)).toBeLessThanOrEqual(1);
		});
	}

	test('Shuffle shows the R key on desktop, names its shortcut, and keeps one line', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const shuffle = page.getByRole('button', { name: 'Shuffle' });
		await expect(shuffle).toHaveAttribute('aria-keyshortcuts', 'R');
		await expect(shuffle).toHaveAttribute('title', 'Shuffle');
		await expect(shuffle.locator('[aria-hidden="true"]', { hasText: 'R' })).toBeVisible();
		for (const name of ['Shuffle', 'Download PNG']) {
			const height = await page
				.getByRole('button', { name })
				.evaluate((button) => button.getBoundingClientRect().height);
			expect(height).toBe(52);
		}
	});
});

test.describe('desktop action bar: whole labels (FaL, session 6 report, note 3)', () => {
	for (const [width, height] of [
		[1280, 800],
		[1440, 900]
	] as const) {
		for (const lang of ['en', 'id'] as const) {
			test(`${width} × ${height}, /${lang}/: Shuffle and Download fit their labels, with the same room to the edge`, async ({
				page
			}) => {
				await page.setViewportSize({ width, height });
				await openCreate(page, `/${lang}/create/`);
				const text = (lang === 'en' ? en : id).create.actions;
				const shuffle = panel(page, lang).getByRole('button', { name: text.shuffle, exact: true });
				const download = panel(page, lang).getByRole('button', {
					name: text.download.replace('{format}', 'PNG')
				});
				const measure = (button: typeof shuffle) =>
					button.evaluate((element) => {
						const box = element.getBoundingClientRect();
						const style = getComputedStyle(element);
						const inner = {
							left: box.left + parseFloat(style.borderLeftWidth),
							right: box.right - parseFloat(style.borderRightWidth)
						};
						const parts = [...element.children].map((child) => child.getBoundingClientRect());
						const left = Math.min(...parts.map((part) => part.left));
						const right = Math.max(...parts.map((part) => part.right));
						return {
							overflow: element.scrollWidth > element.clientWidth,
							before: left - inner.left,
							after: inner.right - right
						};
					});
				const a = await measure(shuffle);
				const b = await measure(download);
				for (const room of [a, b]) {
					expect(room.overflow).toBe(false);
					expect(room.before).toBeGreaterThanOrEqual(2);
					expect(room.after).toBeGreaterThanOrEqual(2);
					expect(Math.abs(room.before - room.after)).toBeLessThanOrEqual(1);
				}
				expect(Math.abs(a.before - b.before)).toBeLessThanOrEqual(1);
			});
		}
	}
});

test.describe('Shuffle and R (PAT-04)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('the button changes only the seed and adds no history entry', async ({ page }) => {
		await openCreate(page, '/en/create/');
		const before = await hashParams(page);
		const length = await page.evaluate(() => history.length);
		await page.getByRole('button', { name: 'Shuffle' }).click();
		await expect.poll(async () => (await hashParams(page)).s).not.toBe(before.s);
		const after = await hashParams(page);
		expect(after.s).toMatch(/^[1-9]\d{0,4}$/);
		expect({ ...after, s: before.s }).toEqual(before);
		expect(await page.evaluate(() => history.length)).toBe(length);
	});

	test('R does the same, with focus on the page or on a button', async ({ page }) => {
		await openCreate(page, '/en/create/');
		for (const focus of ['main#main', 'main aside h2 button']) {
			const before = (await hashParams(page)).s;
			await page.locator(focus).first().focus();
			await page.keyboard.press('r');
			await expect.poll(async () => (await hashParams(page)).s).not.toBe(before);
		}
	});

	test('R does nothing in a text field, in the language list, with Ctrl, Alt, or Meta, or held down', async ({
		page
	}) => {
		await openCreate(page, '/en/create/');
		const seed = (await hashParams(page)).s;
		// A text field Create does not have yet, inserted by the test.
		await page.evaluate(() => {
			const input = document.createElement('input');
			input.type = 'text';
			input.id = 'probe-text';
			document.querySelector('main aside')!.prepend(input);
		});
		await page.locator('#probe-text').focus();
		await page.keyboard.press('r');
		await expect(page.locator('#probe-text')).toHaveValue('r');
		// The language list of the navbar.
		await page.getByRole('button', { name: /English/ }).click();
		await page.getByRole('listbox').getByRole('option').first().focus();
		await page.keyboard.press('r');
		await page.keyboard.press('Escape');
		await page.locator('main#main').focus();
		for (const modifier of ['Control', 'Alt', 'Meta']) {
			await page.keyboard.press(`${modifier}+r`);
		}
		await page.evaluate(() =>
			window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', repeat: true, bubbles: true }))
		);
		await page.waitForTimeout(100);
		expect((await hashParams(page)).s).toBe(seed);
	});
});

test.describe('below 1024 px: summary cards and the sheet (PRD 8.1)', () => {
	for (const [width, height] of [
		[390, 844],
		[800, 1000],
		[360, 640]
	] as const) {
		test(`${width} × ${height}: five cards, one screen, the action bar in view`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page, '/en/create/');
			const cards = page.locator('[data-card]');
			await expect(cards).toHaveCount(5);
			for (const [i, section] of SECTIONS.entries()) {
				await expect(cards.nth(i)).toHaveAttribute('data-card', section);
				await expect(cards.nth(i)).toContainText(en.create.section[section]);
			}
			// Three columns below 372 px, five otherwise (B8).
			const columns = await cards.evaluateAll(
				(all) => new Set(all.map((card) => Math.round(card.getBoundingClientRect().top))).size
			);
			expect(columns).toBe(width < 372 ? 2 : 1);
			// Visuals: an image of the pattern and the palette strip.
			await expect(cards.nth(1).locator('img')).toHaveAttribute('src', /^data:image\/svg\+xml,/);
			await expect(cards.nth(2).locator('rect')).toHaveCount(4);
			await expect(cards.nth(2).locator('rect').first()).toHaveAttribute('fill', '#81b29a');
			expect(await pageScrolls(page)).toEqual({ x: false, y: false });
			expect(await inView(page, 'main aside > :last-child')).toBe(true);
			await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
		});
	}

	test.describe('the sheet', () => {
		test.use({ viewport: { width: 390, height: 844 } });

		test('a card opens it in place of the cards, focus moves in, and the preview stays', async ({
			page
		}) => {
			await openCreate(page, '/en/create/');
			await page.locator('[data-card="color"]').click();
			const sheet = page.getByRole('dialog', { name: 'Color' });
			await expect(sheet).toBeVisible();
			await expect(sheet).toBeFocused();
			await expect(page.locator('[data-card]')).toHaveCount(0);
			await expect(sheet.getByRole('button', { name: 'Done' })).toBeVisible();
			await expect(page.locator(`${PREVIEW} img`).first()).toBeInViewport();
			// Non-modal: the rest of the page is still there for the keyboard and the pointer.
			expect(await sheet.evaluate((dialog) => dialog.matches(':modal'))).toBe(false);
			const before = (await hashParams(page)).s;
			await page.getByRole('button', { name: 'Shuffle', exact: true }).click();
			await expect.poll(async () => (await hashParams(page)).s).not.toBe(before);
			await expect(sheet).toBeVisible();
			expect(await pageScrolls(page)).toEqual({ x: false, y: false });
		});

		test('heights: 404 px, 324 px for Pattern and Color, 132 px for Mode (B9, B10)', async ({
			page
		}) => {
			await openCreate(page, '/en/create/');
			for (const [section, height] of [
				['device', 404],
				['pattern', 324],
				['color', 324],
				['mode', 132],
				['export', 404]
			] as const) {
				await page.locator(`[data-card="${section}"]`).click();
				const box = await page.getByRole('dialog').boundingBox();
				expect(box!.height).toBe(height);
				await page.keyboard.press('Escape');
			}
		});

		for (const way of ['Done', 'Escape', 'swipe'] as const) {
			test(`${way} closes it and focus goes back to the card`, async ({ page }) => {
				await openCreate(page, '/en/create/');
				await page.locator('[data-card="mode"]').click();
				const sheet = page.getByRole('dialog', { name: 'Mode' });
				await expect(sheet).toBeVisible();
				if (way === 'Done') await sheet.getByRole('button', { name: 'Done' }).click();
				if (way === 'Escape') await page.keyboard.press('Escape');
				if (way === 'swipe') {
					const head = await sheet.getByRole('heading').boundingBox();
					await page.mouse.move(head!.x + 4, head!.y + 4);
					await page.mouse.down();
					await page.mouse.move(head!.x + 4, head!.y + 40, { steps: 4 });
					await page.mouse.move(head!.x + 4, head!.y + 72, { steps: 4 });
					await page.mouse.up();
				}
				await expect(sheet).toBeHidden();
				await expect(page.locator('[data-card="mode"]')).toBeFocused();
			});
		}

		test('a short swipe does not close it, and the sheet follows the finger meanwhile', async ({
			page
		}) => {
			await openCreate(page, '/en/create/');
			await page.locator('[data-card="device"]').click();
			const sheet = page.getByRole('dialog');
			const head = await sheet.getByRole('heading').boundingBox();
			const top = (await sheet.boundingBox())!.y;
			await page.mouse.move(head!.x + 4, head!.y + 4);
			await page.mouse.down();
			await page.mouse.move(head!.x + 4, head!.y + 44, { steps: 4 });
			expect((await sheet.boundingBox())!.y).toBeCloseTo(top + 40, 0);
			await page.mouse.up();
			await expect(sheet).toBeVisible();
			expect((await sheet.boundingBox())!.y).toBe(top);
		});

		test('with reduced motion the sheet does not move while dragged, and still closes', async ({
			page
		}) => {
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await openCreate(page, '/en/create/');
			await page.locator('[data-card="device"]').click();
			const sheet = page.getByRole('dialog');
			const head = await sheet.getByRole('heading').boundingBox();
			const top = (await sheet.boundingBox())!.y;
			await page.mouse.move(head!.x + 4, head!.y + 4);
			await page.mouse.down();
			await page.mouse.move(head!.x + 4, head!.y + 80, { steps: 4 });
			expect((await sheet.boundingBox())!.y).toBe(top);
			await page.mouse.up();
			await expect(sheet).toBeHidden();
		});

		test('Indonesian names: Perangkat and Selesai', async ({ page }) => {
			await openCreate(page, '/id/create/');
			await page.locator('[data-card="device"]').click();
			const sheet = page.getByRole('dialog', { name: 'Perangkat' });
			await expect(sheet.getByRole('button', { name: 'Selesai' })).toBeVisible();
		});
	});

	test('below 330 px of bar Shuffle shows only its icon and keeps its name', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 640 });
		await openCreate(page, '/en/create/');
		const shuffle = page.getByRole('button', { name: 'Shuffle' });
		const box = await shuffle.boundingBox();
		expect(box!.width).toBe(52);
		await expect(page.getByRole('button', { name: 'Download PNG' })).toBeVisible();
	});
});

test.describe('link notice with the new layout (Pemberitahuan link)', () => {
	// At 320 × 568 the preview keeps its 72 px minimum, so the page grows and the action bar is
	// reached by scrolling (FaL, after the session 4 report); on the larger screens it is in view.
	for (const [width, height, scrolls] of [
		[320, 568, true],
		[390, 844, false],
		[1280, 800, false]
	] as const) {
		test(`${width} × ${height}: the notice is above the preview, no sideways scroll, the action bar ${scrolls ? 'reached by scrolling and not covered' : 'in view'}`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page, '/en/create/', 'v=2&p=arcs&s=42&d=ios-63');
			const notice = await page.getByRole('alert').boundingBox();
			const stage = await page.locator(`${PREVIEW} > *`).first().boundingBox();
			expect(notice!.y + notice!.height).toBeLessThanOrEqual(stage!.y + 0.5);
			expect(await pageScrolls(page)).toEqual({ x: false, y: scrolls });
			const download = page.getByRole('button', { name: 'Download PNG' });
			if (scrolls) await download.scrollIntoViewIfNeeded();
			await expect(download).toBeInViewport({ ratio: 1 });
			// Nothing lies on top of it.
			expect(
				await download.evaluate((button) => {
					const box = button.getBoundingClientRect();
					const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
					return top !== null && button.contains(top);
				})
			).toBe(true);
		});
	}

	/** The stage, the notice (if any), the aside, and the navbar, as viewport boxes. */
	const boxes = (page: Page) =>
		page.evaluate((preview) => {
			const rect = (element: Element | null) => {
				const box = element?.getBoundingClientRect();
				return box === undefined ? null : { top: box.top, bottom: box.bottom };
			};
			return {
				navbar: rect(document.querySelector('nav'))!,
				notice: rect(document.querySelector('.notice')),
				stage: rect(document.querySelector(`${preview} > *`))!,
				aside: rect(document.querySelector('main aside'))!,
				images: [...document.querySelectorAll(`${preview} img`)].map(
					(image) => image.getBoundingClientRect().height
				)
			};
		}, PREVIEW);

	// The minimum height of the stage below 1024 px is for the notice; without it nothing moves.
	for (const [width, height] of [
		[360, 640],
		[390, 844]
	] as const) {
		for (const sheet of [false, true]) {
			test(`${width} × ${height}${sheet ? ', sheet open' : ''}, no notice: the stage takes the room between navbar and cards, and the page does not scroll`, async ({
				page
			}) => {
				await page.setViewportSize({ width, height });
				await openCreate(page, '/en/create/');
				if (sheet) {
					await page.locator('[data-card="device"]').click();
					await expect(page.getByRole('dialog', { name: 'Device' })).toBeVisible();
				}
				const { navbar, notice, stage, aside, images } = await boxes(page);
				expect(notice).toBeNull();
				expect(Math.abs(stage.top - navbar.bottom)).toBeLessThanOrEqual(1);
				expect(Math.abs(stage.bottom - aside.top)).toBeLessThanOrEqual(1);
				expect(images.every((image) => image > 72)).toBe(true);
				expect(await pageScrolls(page)).toEqual({ x: false, y: false });
			});
		}
	}

	// With the notice and an open sheet on a short phone the images keep 72 px (--space-8), and the
	// page grows and scrolls instead of the preview shrinking to nothing.
	for (const [width, height] of [
		[360, 640],
		[375, 667]
	] as const) {
		test(`${width} × ${height}, #v=2&p=zzz, sheet open: images at least 72 px high, nothing overlaps, the page scrolls to Done`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await openCreate(page, '/en/create/', 'v=2&p=zzz');
			await page.locator('[data-card="device"]').click();
			const sheet = page.getByRole('dialog', { name: 'Device' });
			await expect(sheet).toBeVisible();
			await expect(page.getByRole('alert')).toBeVisible();

			const { notice, stage, aside, images } = await boxes(page);
			expect(images).toHaveLength(2);
			for (const image of images) expect(image).toBeGreaterThanOrEqual(72 - 0.5);
			expect(notice!.bottom).toBeLessThanOrEqual(stage.top + 0.5);
			expect(stage.bottom).toBeLessThanOrEqual(aside.top + 0.5);
			expect(await pageScrolls(page)).toEqual({ x: false, y: true });

			await sheet.getByRole('button', { name: 'Done' }).scrollIntoViewIfNeeded();
			await expect(sheet.getByRole('button', { name: 'Done' })).toBeInViewport({ ratio: 1 });
			await expect(page.getByRole('button', { name: 'Download PNG' })).toBeVisible();
		});
	}
});

test.describe('accessibility of the new parts (NFR Aksesibilitas)', () => {
	for (const scheme of ['light', 'dark'] as const) {
		test(`${scheme}: desktop with Export open and the phone sheet pass axe`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme });
			await page.setViewportSize({ width: 1280, height: 800 });
			await openCreate(page, '/en/create/');
			await panel(page)
				.getByRole('button', { name: /Export/ })
				.click();
			let results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
			expect(results.violations).toEqual([]);
			await page.setViewportSize({ width: 390, height: 844 });
			await page.locator('[data-card="device"]').click();
			await expect(page.getByRole('dialog')).toBeVisible();
			results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
			expect(results.violations).toEqual([]);
		});
	}
});
