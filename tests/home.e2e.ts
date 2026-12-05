import type { Page } from '@playwright/test';
import { LICENSE_URL } from '../src/lib/site';
import en from '../src/lib/i18n/en.json' with { type: 'json' };
import id from '../src/lib/i18n/id.json' with { type: 'json' };
import { expect, open, test } from './helpers/site';

// Home: hero, Features, FAQ, and footer (HOME-01 to HOME-03, HOME-09 to HOME-13, HOME-15, HOME-22,
// PRV-05, NAV-14). axe runs on Home in tests/a11y.e2e.ts and the JavaScript budget in
// tests/budget.e2e.ts.

const DICTS = { en, id } as const;
const ITEMS = ['1', '2', '3', '4', '5', '6'] as const;

type Box = { top: number; bottom: number; left: number; right: number; height: number };

const box = (page: Page, selector: string): Promise<Box> =>
	page
		.locator(selector)
		.first()
		.evaluate((el) => {
			const { top, bottom, left, right, height } = el.getBoundingClientRect();
			return { top, bottom, left, right, height };
		});

const heroButton = (page: Page, name: string) =>
	page.locator('.hero').getByRole('link', { name, exact: true });

/** Relative luminance of a computed CSS color, in `rgb()` or `color(srgb ...)` form (WCAG 2). */
function luminance(color: string): number {
	const rgb = /^rgba?\(([^)]+)\)$/.exec(color);
	const srgb = /^color\(srgb ([^)]+)\)$/.exec(color);
	const channels = rgb
		? rgb[1].split(/[\s,]+/).map((v) => Number(v) / 255)
		: srgb![1].split(/\s+/).map(Number);
	const [r, g, b] = channels
		.slice(0, 3)
		.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (light + 0.05) / (dark + 0.05);
}

test.describe('structure (HOME-15, HOME-22)', () => {
	test('main holds the hero, Features, and FAQ in order, and the footer is outside it', async ({
		page
	}) => {
		await open(page, '/en/');
		const order = await page.evaluate(() =>
			[...document.querySelectorAll('main > *')].map((el) => el.id || el.className.split(' ')[0])
		);
		expect(order).toEqual(['hero', 'features', 'faq']);
		await expect(page.locator('main footer')).toHaveCount(0);
		await expect(page.locator('body footer')).toHaveCount(1);
		await expect(page.locator('main + footer')).toHaveCount(1);
	});

	test('the first Tab reaches the skip link and Enter moves focus to main', async ({ page }) => {
		await open(page, '/en/');
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.locator('main#main')).toBeFocused();
	});

	test('the section headings stand above their content, without numbers', async ({ page }) => {
		await open(page, '/en/');
		await expect(page.locator('#features > h2')).toHaveText(en.home.features.title);
		await expect(page.locator('#faq > h2')).toHaveText(en.home.faq.title);
		for (const section of ['#features', '#faq']) {
			const heading = await box(page, `${section} > h2`);
			const content = await box(page, `${section} > div`);
			expect(heading.bottom, section).toBeLessThanOrEqual(content.top);
		}
	});
});

test.describe('hero (HOME-01, HOME-02, HOME-03)', () => {
	for (const lang of ['en', 'id'] as const) {
		test(`texts and links in ${lang} (HOME-01, HOME-02)`, async ({ page }) => {
			await open(page, `/${lang}/`);
			const t = DICTS[lang].home;
			await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.heading);
			await expect(page.locator('.hero .subtitle')).toHaveText(t.hero.subtitle);
			// Nothing but the heading, subtitle, buttons, and picture: no extra info line.
			await expect(page.locator('.hero p')).toHaveCount(1);
			await expect(heroButton(page, t.hero.create)).toHaveAttribute('href', `/${lang}/create/`);
			await expect(heroButton(page, t.hero.preview)).toHaveAttribute('href', '#preview');
			await expect(page.getByRole('img', { name: t.hero.art })).toHaveCount(1);
		});
	}

	test('the DOM order is heading, subtitle, buttons, picture', async ({ page }) => {
		await open(page, '/en/');
		const order = await page.evaluate(() =>
			[
				...document.querySelectorAll('.hero h1, .hero .subtitle, .hero .actions, .hero .picture')
			].map((el) => (el.matches('h1') ? 'h1' : el.className.split(' ')[0]))
		);
		expect(order).toEqual(['h1', 'subtitle', 'actions', 'picture']);
	});

	// From 360 × 640 the navbar and hero fill one screen with the heading, picture, and both buttons
	// in full view (HOME-03).
	for (const [width, height] of [
		[360, 640],
		[375, 667],
		[390, 700],
		[390, 844],
		[412, 915],
		[768, 1024],
		[1280, 800],
		[2560, 1440]
	] as const) {
		for (const lang of ['en', 'id'] as const) {
			test(`fits one screen at ${width} × ${height} in ${lang}`, async ({ page }) => {
				await page.setViewportSize({ width, height });
				await open(page, `/${lang}/`);
				const nav = await box(page, 'nav');
				const hero = await box(page, '.hero');
				expect(nav.height + hero.height).toBe(height);
				for (const selector of [
					'.hero h1',
					'.hero .picture',
					'.hero .actions .primary',
					'.hero .actions .secondary'
				]) {
					const item = await box(page, selector);
					expect(item.top, selector).toBeGreaterThanOrEqual(nav.bottom);
					expect(item.bottom, selector).toBeLessThanOrEqual(height);
				}
			});
		}
	}

	test('under 1024 px the buttons sit side by side under the picture', async ({ page }) => {
		for (const width of [360, 390, 800, 1023]) {
			await page.setViewportSize({ width, height: 900 });
			await open(page, '/en/');
			const picture = await box(page, '.hero .picture');
			const primary = await box(page, '.hero .primary');
			const secondary = await box(page, '.hero .secondary');
			expect(primary.top, `${width} px`).toBeGreaterThan(picture.bottom);
			expect(secondary.top, `${width} px`).toBe(primary.top);
			expect(secondary.left, `${width} px`).toBeGreaterThan(primary.right);
		}
	});

	test('from 1024 px the hero has two columns, with the buttons under the subtitle', async ({
		page
	}) => {
		for (const width of [1024, 1280]) {
			await page.setViewportSize({ width, height: 800 });
			await open(page, '/en/');
			const subtitle = await box(page, '.hero .subtitle');
			const primary = await box(page, '.hero .primary');
			const picture = await box(page, '.hero .picture');
			expect(primary.top, `${width} px`).toBeGreaterThan(subtitle.bottom);
			expect(picture.left, `${width} px`).toBeGreaterThan(primary.right);
		}
	});

	test('the headline is 2.75rem under 380 px', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 800 });
		await open(page, '/en/');
		await expect(page.locator('h1')).toHaveCSS('font-size', '44px');
		await page.setViewportSize({ width: 380, height: 800 });
		await expect(page.locator('h1')).not.toHaveCSS('font-size', '44px');
	});

	test('the mockup is 170 px wide on short phones and 220 px on phones held sideways', async ({
		page
	}) => {
		for (const [width, height, expected] of [
			[390, 700, 170],
			[390, 740, 170],
			[844, 390, 220]
		] as const) {
			await page.setViewportSize({ width, height });
			await open(page, '/en/');
			const picture = await box(page, '.hero .picture');
			expect(picture.right - picture.left, `${width} × ${height}`).toBe(expected);
		}
	});
});

test.describe('the navbar Create button follows the hero buttons (NAV-14)', () => {
	test('at 1280 × 800 it is hidden on the first screen and shown after scrolling past them', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/en/');
		const create = page.locator('nav a.create');
		await expect(create).toHaveCSS('visibility', 'hidden');
		await expect(page.locator('a.create')).toHaveCount(1);
		// The row of hero buttons just under the bar still counts as out of view.
		const actions = await box(page, '.hero .actions');
		const nav = await box(page, 'nav');
		await page.evaluate(
			(y) => window.scrollTo({ top: y, behavior: 'instant' }),
			actions.top - nav.bottom + 1
		);
		await expect(create).toBeVisible();
		await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
		await expect(create).toHaveCSS('visibility', 'hidden');
	});

	test('at 320 × 568 the hero buttons are below the screen, so it is shown from the start', async ({
		page
	}) => {
		await page.setViewportSize({ width: 320, height: 568 });
		await open(page, '/en/');
		await expect(page.locator('nav a.create')).toBeVisible();
	});

	test('at 844 × 390 (a phone held sideways) it is shown from the start', async ({ page }) => {
		await page.setViewportSize({ width: 844, height: 390 });
		await open(page, '/en/');
		await expect(page.locator('nav a.create')).toBeVisible();
	});
});

test.describe('the navbar Create button before the page runs (NAV-14)', () => {
	test('the prerendered HTML shows it; only the inline script and the hero change that', async ({
		request
	}) => {
		const html = await (await request.get('/en/')).text();
		expect(html).not.toMatch(/data-js|data-create-shown/);
	});

	for (const [width, height] of [
		[1280, 800],
		[320, 568]
	] as const) {
		test(`with scripts it is hidden from the first paint until the hero has looked, at ${width} × ${height}`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			// Only the inline scripts run: the app modules never arrive, so the hero never looks.
			await page.route('**/_app/immutable/**/*.js', (route) => route.abort());
			await page.goto('/en/');
			await expect(page.locator('html')).toHaveAttribute('data-js', '');
			await expect(page.locator('nav a.create')).toHaveCSS('visibility', 'hidden');
		});
	}

	test('at 320 × 568 the hero then shows it, since its own buttons are below the screen', async ({
		page
	}) => {
		await page.setViewportSize({ width: 320, height: 568 });
		await open(page, '/en/');
		await expect(page.locator('nav a.create')).toHaveAttribute('data-create-shown', '');
		await expect(page.locator('nav a.create')).toBeVisible();
	});
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

	test('the navbar Create button stays shown (NAV-14)', async ({ page }) => {
		await page.goto('/en/');
		await expect(page.locator('nav a.create')).toBeVisible();
	});

	test('the FAQ still opens and closes', async ({ page }) => {
		await page.goto('/en/');
		const second = page.locator('#faq details').nth(1);
		await second.locator('summary').click();
		await expect(second).toHaveAttribute('open', '');
	});
});

test.describe('Features (HOME-09, HOME-10)', () => {
	for (const lang of ['en', 'id'] as const) {
		test(`three items in order with their texts in ${lang}`, async ({ page }) => {
			await open(page, `/${lang}/`);
			const t = DICTS[lang].home.features;
			const items = page.locator('#features .item');
			await expect(items).toHaveCount(3);
			const keys = ['private', 'palettes', 'export'] as const;
			for (const [i, key] of keys.entries()) {
				await expect(items.nth(i).locator('h3')).toHaveText(t[key].title);
				await expect(items.nth(i).locator('p')).toHaveText(t[key].text);
			}
		});
	}

	test('the titles stay in English on Indonesian pages', async ({ page }) => {
		await open(page, '/id/');
		await expect(page.locator('#features h3')).toHaveText([
			'Private & Free',
			'Custom Palettes',
			'PNG & SVG'
		]);
	});

	test('the items are not clickable and have no shadow; the pictures are hidden from readers', async ({
		page
	}) => {
		await open(page, '/en/');
		await expect(page.locator('#features a, #features button')).toHaveCount(0);
		const items = page.locator('#features .item');
		for (let i = 0; i < 3; i++) {
			await expect(items.nth(i)).toHaveCSS('box-shadow', 'none');
			await expect(items.nth(i).locator('.pic')).toHaveCSS('box-shadow', 'none');
			await expect(items.nth(i).locator('.pic')).toHaveAttribute('aria-hidden', 'true');
		}
	});

	for (const [width, columns] of [
		[1280, 3],
		[800, 2],
		[390, 1]
	] as const) {
		test(`${columns} column(s) at ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await open(page, '/en/');
			const lefts = await page
				.locator('#features .item')
				.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().left)));
			expect(new Set(lefts).size).toBe(columns);
		});
	}
});

test.describe('FAQ (HOME-11, HOME-12)', () => {
	for (const lang of ['en', 'id'] as const) {
		test(`six questions and answers in ${lang}, the first one open`, async ({ page }) => {
			await open(page, `/${lang}/`);
			const t = DICTS[lang].home.faq.items;
			const details = page.locator('#faq details');
			await expect(details).toHaveCount(6);
			for (const [i, item] of ITEMS.entries()) {
				await expect(details.nth(i).locator('summary')).toHaveText(t[item].q);
				await expect(details.nth(i).locator('p')).toHaveText(t[item].a);
				if (i === 0) await expect(details.nth(i)).toHaveAttribute('open', '');
				else await expect(details.nth(i)).not.toHaveAttribute('open');
			}
			await expect(page.locator('#faq summary :is(h1, h2, h3, h4, h5, h6)')).toHaveCount(0);
		});
	}

	test('Enter and Space open and close a question', async ({ page }) => {
		await open(page, '/en/');
		const second = page.locator('#faq details').nth(1);
		await second.locator('summary').focus();
		await page.keyboard.press('Enter');
		await expect(second).toHaveAttribute('open', '');
		await page.keyboard.press('Space');
		await expect(second).not.toHaveAttribute('open');
	});

	test('no boxes: the questions are split by 4 px lines', async ({ page }) => {
		await open(page, '/en/');
		const first = page.locator('#faq details').first();
		await expect(first).toHaveCSS('border-bottom-width', '4px');
		await expect(first).toHaveCSS('border-left-width', '0px');
		await expect(first).toHaveCSS('box-shadow', 'none');
	});
});

test.describe('footer (HOME-13)', () => {
	for (const lang of ['en', 'id'] as const) {
		test(`the copyright line and the licence link in ${lang}`, async ({ page }) => {
			await open(page, `/${lang}/`);
			const t = DICTS[lang].home.footer;
			const year = new Date().getFullYear();
			await expect(page.locator('footer p')).toHaveText(
				`© ${year} ${t.name} ${t.madeBy} ${t.author}`
			);
			const link = page.locator('footer').getByRole('link', { name: t.license });
			await expect(link).toHaveAttribute('href', LICENSE_URL);
			await expect(page.locator('footer a')).toHaveCount(1);
			await expect(page.locator('footer .row')).toHaveCSS('padding-top', '28px');
			await expect(page.locator('footer .row')).toHaveCSS('padding-bottom', '32px');
		});
	}

	for (const colorScheme of ['light', 'dark'] as const) {
		test(`the dimmed text and the link reach 4.5:1 in the ${colorScheme} theme`, async ({
			page
		}) => {
			await page.emulateMedia({ colorScheme });
			await open(page, '/en/');
			const background = await page
				.locator('footer')
				.evaluate((el) => getComputedStyle(el).backgroundColor);
			for (const selector of ['footer .dim', 'footer strong', 'footer a']) {
				const color = await page
					.locator(selector)
					.first()
					.evaluate((el) => getComputedStyle(el).color);
				expect(contrast(color, background), selector).toBeGreaterThanOrEqual(4.5);
			}
		});
	}

	test('one row at 1280 px; the link goes under the line at 390 px', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/en/');
		let line = await box(page, 'footer p');
		let link = await box(page, 'footer a');
		expect(
			Math.abs((line.top + line.bottom) / 2 - (link.top + link.bottom) / 2)
		).toBeLessThanOrEqual(1);
		await page.setViewportSize({ width: 390, height: 800 });
		line = await box(page, 'footer p');
		link = await box(page, 'footer a');
		expect(link.top).toBeGreaterThanOrEqual(line.bottom);
	});
});

test.describe('sections (HOME-15)', () => {
	test('Features and FAQ keep their heading under the navbar when opened from a link', async ({
		page
	}) => {
		await open(page, '/en/');
		const navHeight = (await box(page, 'nav')).height;
		for (const section of ['#features', '#faq']) {
			await expect(page.locator(section)).toHaveCSS('scroll-margin-top', `${navHeight}px`);
		}
		await page.goto('/en/#faq');
		await expect
			.poll(async () => Math.round((await box(page, '#faq')).top))
			.toBe(Math.round(navHeight));
	});

	test('FAQ is at least one screen under the navbar', async ({ page }) => {
		for (const [width, height] of [
			[390, 844],
			[1280, 800],
			[2560, 1440]
		] as const) {
			await page.setViewportSize({ width, height });
			await open(page, '/en/');
			const nav = await box(page, 'nav');
			const faq = await box(page, '#faq');
			expect(faq.height, `${width} × ${height}`).toBeGreaterThanOrEqual(height - nav.height);
		}
	});

	test('no horizontal scroll from 360 to 2560 px (NFR Responsif)', async ({ page }) => {
		for (const lang of ['en', 'id']) {
			await open(page, `/${lang}/`);
			for (const width of [360, 390, 800, 1280, 2560]) {
				await page.setViewportSize({ width, height: 800 });
				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth - window.innerWidth
				);
				expect(overflow, `${lang} at ${width} px`).toBeLessThanOrEqual(0);
			}
		}
	});
});

test.describe('the hero mockup (HOME-04 first frame, PRV-05, NFR Performa)', () => {
	test('both variants of the wallpaper are in the prerendered HTML', async ({ request }) => {
		const html = await (await request.get('/en/')).text();
		expect(
			html.match(/<img class="wallpaper (light|dark)[^"]*" src="data:image\/svg\+xml/g)
		).toHaveLength(2);
	});

	for (const colorScheme of ['light', 'dark'] as const) {
		test(`only the ${colorScheme} wallpaper shows in the ${colorScheme} theme`, async ({
			page
		}) => {
			await page.emulateMedia({ colorScheme });
			await open(page, '/en/');
			const other = colorScheme === 'light' ? 'dark' : 'light';
			await expect(page.locator(`.wallpaper.${colorScheme}`)).toBeVisible();
			await expect(page.locator(`.wallpaper.${other}`)).toBeHidden();
			await expect(page.locator(`.corner.${other}`)).toBeHidden();
			await expect(page.locator(`#features .pic svg.${other}`)).toHaveCount(3);
			for (const svg of await page.locator(`#features .pic svg.${other}`).all()) {
				await expect(svg).toBeHidden();
			}
		});
	}

	test('the theme toggle swaps the wallpaper without a reload', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await open(page, '/en/');
		await page.getByRole('button', { name: 'Dark mode' }).click();
		await expect(page.locator('.wallpaper.dark')).toBeVisible();
		await expect(page.locator('.wallpaper.light')).toBeHidden();
	});

	test('a generic device frame: rounded, 4 px edge, hard shadow, and nothing but the wallpaper', async ({
		page
	}) => {
		await open(page, '/en/');
		const frame = page.locator('.hero .frame');
		await expect(frame).toHaveCSS('border-top-width', '4px');
		await expect(frame).not.toHaveCSS('border-top-left-radius', '0px');
		// Computed as "<color> <x> <y> <blur> <spread>": offset down and right, and no blur.
		const shadow = await frame.evaluate((el) => getComputedStyle(el).boxShadow);
		const [x, y, blur] = shadow
			.replace(/^(rgba?|color)\([^)]*\)\s*/, '')
			.split(/\s+/)
			.map((value) => parseFloat(value));
		expect(x, shadow).toBeGreaterThan(0);
		expect(y, shadow).toBeGreaterThan(0);
		expect(blur, shadow).toBe(0);
		await expect(frame).toHaveText('');
		await expect(frame.locator('img')).toHaveCount(2);
		await expect(frame.locator('svg')).toHaveCount(0);
	});
});
