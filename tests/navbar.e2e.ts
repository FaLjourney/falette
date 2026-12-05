import type { Page, Route } from '@playwright/test';
import { expect, open, test } from './helpers/site';

// The navbar (NAV-01 to NAV-06, NAV-13, NAV-14, THM-03, THM-05, HOME-22). The language menu has its
// own file, tests/language-menu.e2e.ts, and axe runs in tests/a11y.e2e.ts.

const HOME_WIDTHS = [
	320, 359, 360, 375, 379, 380, 381, 390, 399, 400, 767, 768, 899, 900, 906, 907, 959, 960, 1024,
	1440, 1441, 2560
];
const CREATE_WIDTHS = [360, 900, 1023, 1024, 1440];

/** Rectangles of the visible links and buttons of the bar, and the bar itself. */
async function barState(page: Page) {
	return page.evaluate(() => {
		const nav = document.querySelector('nav')!;
		const bar = nav.querySelector('.bar')!;
		const barRect = bar.getBoundingClientRect();
		const barStyle = getComputedStyle(bar);
		const items = [...nav.querySelectorAll<HTMLElement>('a, button')]
			.filter(
				(el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
			)
			.map((el) => {
				const rect = el.getBoundingClientRect();
				return {
					name: el.getAttribute('aria-label') ?? el.textContent!.trim(),
					left: rect.left,
					right: rect.right,
					top: rect.top,
					bottom: rect.bottom
				};
			});
		return {
			navHeight: nav.getBoundingClientRect().height,
			barLeft: barRect.left,
			barRight: barRect.right,
			barWidth: barRect.width,
			padLeft: parseFloat(barStyle.paddingLeft),
			padRight: parseFloat(barStyle.paddingRight),
			overflow: document.documentElement.scrollWidth - window.innerWidth,
			items
		};
	});
}

type BarState = Awaited<ReturnType<typeof barState>>;

/** One row, no overlap, nothing past the padding of the bar, and no horizontal scroll (NFR Responsif). */
function expectFits(state: BarState, width: number) {
	const centre = (state.navHeight - 4) / 2;
	for (const item of state.items) {
		expect(
			Math.abs((item.top + item.bottom) / 2 - centre),
			`${item.name} is on the middle line at ${width} px`
		).toBeLessThanOrEqual(1);
	}
	const sorted = [...state.items].sort((a, b) => a.left - b.left);
	for (let i = 1; i < sorted.length; i++) {
		expect(
			sorted[i - 1].right,
			`${sorted[i - 1].name} ends before ${sorted[i].name} at ${width} px`
		).toBeLessThanOrEqual(sorted[i].left + 0.01);
	}
	expect(sorted[0].left, `left edge at ${width} px`).toBeGreaterThanOrEqual(
		state.barLeft + state.padLeft - 0.5
	);
	expect(sorted.at(-1)!.right, `right edge at ${width} px`).toBeLessThanOrEqual(
		state.barRight - state.padRight + 0.5
	);
	expect(state.overflow, `horizontal scroll at ${width} px`).toBeLessThanOrEqual(0);
}

const focusedName = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement as HTMLElement;
		return el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '';
	});

/** Presses Tab from the top of the page until the control with this name has focus. */
async function tabTo(page: Page, name: string) {
	for (let i = 0; i < 14; i++) {
		await page.keyboard.press('Tab');
		if ((await focusedName(page)) === name) return;
	}
	throw new Error(`Tab never reached ${name}`);
}

/**
 * Gives the page something to scroll. The height goes on the wrapper of the page, as real content
 * would: the sticky bar can only travel inside it. Set from script, since the CSP blocks style attributes.
 */
const makeTall = (page: Page) =>
	page.evaluate(() => {
		document.querySelector<HTMLElement>('[data-page]')!.style.minHeight = '3000px';
	});

/**
 * Scrolls Home until the hero buttons are out of view, so the navbar shows its Create button: on the
 * first screen the hero holds the only Create (NAV-14).
 */
async function showCreate(page: Page) {
	await page.evaluate(() =>
		document.getElementById('features')!.scrollIntoView({ behavior: 'instant' })
	);
	await expect(page.locator('nav a.create')).toBeVisible();
}

const css = (page: Page, selector: string, property: string) =>
	page
		.locator(selector)
		.first()
		.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);

test.describe('desktop bar', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('Tab goes through the skip link, logo, Create, the links, the language menu, and the theme toggle', async ({
		page
	}) => {
		await open(page, '/en/');
		const tabOrder = async (count: number) => {
			const order: string[] = [];
			for (let i = 0; i < count; i++) {
				await page.keyboard.press('Tab');
				order.push(await focusedName(page));
			}
			return order;
		};
		const links = ['Preview', 'Patterns', 'Features', 'FAQ', 'Language: English', 'Dark mode'];
		// On the first screen the hidden Create is skipped, and Tab goes on to the hero (NAV-14).
		expect(await tabOrder(9)).toEqual(['Skip to content', 'Falette', ...links, 'Create']);
		// A fresh visit, not a reload: a reload restores the scroll position after the page has run.
		await open(page, '/en/');
		await showCreate(page);
		expect(await tabOrder(9)).toEqual(['Skip to content', 'Falette', 'Create', ...links]);
	});

	test('the menu button is not in the Tab order from 900 px', async ({ page }) => {
		await open(page, '/en/');
		await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
	});

	for (const [lang, path] of [
		['en', '/en/'],
		['id', '/id/'],
		['en', '/en/create/'],
		['id', '/id/create/']
	] as const) {
		test(`links go to the active language on ${path} (NAV-01, NAV-02)`, async ({ page }) => {
			await open(page, path);
			const hrefs = await page
				.locator('nav a')
				.evaluateAll((links) => links.map((a) => a.getAttribute('href')));
			expect(hrefs).toEqual([
				`/${lang}/`,
				`/${lang}/create/`,
				`/${lang}/#preview`,
				`/${lang}/#patterns`,
				`/${lang}/#features`,
				`/${lang}/#faq`
			]);
		});
	}

	test('the logo reads in both themes (NAV-01)', async ({ page }) => {
		await open(page, '/en/');
		await page.emulateMedia({ colorScheme: 'light' });
		await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
		expect(await css(page, '.tile', 'fill')).toBe('rgb(0, 0, 0)');
		expect(await css(page, '.letter', 'fill')).toBe('rgb(255, 255, 255)');
		expect(await css(page, '.dot', 'fill')).toBe('rgb(255, 107, 107)');
		await page.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
		expect(await css(page, '.tile', 'fill')).toBe('rgb(255, 255, 255)');
		expect(await css(page, '.letter', 'fill')).toBe('rgb(0, 0, 0)');
		expect(await css(page, '.dot', 'fill')).toBe('rgb(255, 107, 107)');
	});

	test('in forced colours the logo mark uses the system text and background colours', async ({
		page
	}) => {
		// A light site theme on a dark system scheme (Windows high contrast black): without the forced
		// colours rule the F keeps the site's white, on a tile that is now white too.
		await page.addInitScript(() => localStorage.setItem('falette:theme', 'light'));
		await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
		await open(page, '/en/');
		const [tile, letter] = await Promise.all([
			css(page, '.tile', 'fill'),
			css(page, '.letter', 'fill')
		]);
		const [text, canvas] = await page.evaluate(() => {
			const probe = (value: string) => {
				const el = document.createElement('span');
				el.style.color = value;
				document.body.append(el);
				const color = getComputedStyle(el).color;
				el.remove();
				return color;
			};
			return [probe('CanvasText'), probe('Canvas')];
		});
		expect(text).not.toBe(canvas);
		expect(tile).toBe(text);
		expect(letter).toBe(canvas);
	});

	test('the bar has a solid background and a 4 px line, and the labels use the design system type', async ({
		page
	}) => {
		await open(page, '/en/');
		expect(await css(page, 'nav', 'background-color')).toBe('rgb(255, 255, 255)');
		expect(await css(page, 'nav', 'border-bottom-width')).toBe('4px');
		expect(await css(page, 'nav', 'border-bottom-color')).toBe('rgb(0, 0, 0)');
		// FaL, 5 December 2026: the Create label is 12 px, and the wordmark is tightened by 0.02em.
		expect(await css(page, '.create', 'font-size')).toBe('12px');
		expect(await css(page, '.name', 'letter-spacing')).toBe('-0.4px');
		expect(await css(page, '.link', 'font-size')).toBe('12px');
	});

	test('the bar stays at the top while the page scrolls (NAV-04)', async ({ page }) => {
		await open(page, '/en/');
		await makeTall(page);
		await page.evaluate(() => window.scrollTo(0, 600));
		expect(await page.evaluate(() => scrollY)).toBe(600);
		expect((await page.locator('nav').boundingBox())!.y).toBe(0);
	});

	test('the spacing between the controls, on Home and on Create (NAV-13)', async ({ page }) => {
		for (const path of ['/en/', '/en/create/']) {
			await open(page, path);
			if (path === '/en/') await showCreate(page);
			const gaps = async () => {
				const state = await barState(page);
				const sorted = [...state.items].sort((a, b) => a.left - b.left);
				return sorted
					.slice(1)
					.map((item, i) => Math.round((item.left - sorted[i].right) * 100) / 100);
			};
			// Logo, Create, Preview, Patterns, Features, FAQ, language, theme: Create is a button in the bar
			// on Home and the first link of the panel on Create, and sits in the same place.
			const gap = await gaps();
			const fromLogo = gap.shift()!;
			expect(fromLogo, `${path} logo to the first control`).toBeGreaterThanOrEqual(16);
			expect(gap, path).toEqual([24, 24, 24, 24, 24, 16]);
		}
	});
});

test.describe('the bar from 900 to 959 px', () => {
	test.use({ viewport: { width: 930, height: 800 } });

	test('is tighter: 16 px between the links', async ({ page }) => {
		for (const path of ['/en/', '/en/create/']) {
			await open(page, path);
			if (path === '/en/') await showCreate(page);
			const state = await barState(page);
			const sorted = [...state.items].sort((a, b) => a.left - b.left).slice(1);
			// Rounded like the 1280 px test: Firefox lays text out in fractions of a pixel, so a 16 px gap
			// comes back as 15.99998.
			const gaps = sorted
				.slice(1)
				.map((item, i) => Math.round((item.left - sorted[i].right) * 100) / 100);
			expect(gaps, path).toEqual(gaps.map(() => 16));
			expect(state.padLeft, `${path} padding`).toBe(path === '/en/' ? 24 : 16);
		}
	});
});

test.describe('Create in the bar (NAV-13, NAV-14)', () => {
	test('on Home it is a pop button to the left of Preview', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/en/');
		await showCreate(page);
		const create = page.locator('nav a.create');
		await expect(create).not.toHaveAttribute('aria-current', /.*/);
		expect(await css(page, 'nav a.create', 'box-shadow')).toContain('4px 4px 0px');
		const state = await barState(page);
		const left = (name: string) => state.items.find((item) => item.name === name)!.left;
		expect(left('Create')).toBeLessThan(left('Preview'));
	});

	test('on Create it is the link of the active page, underlined, not a button', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/id/create/');
		const create = page.getByRole('link', { name: 'Create' });
		await expect(create).toHaveAttribute('aria-current', 'page');
		expect(await css(page, 'nav .link[aria-current]', 'box-shadow')).toContain('0px -2px 0px');
		await expect(page.locator('nav a.create')).toHaveCount(0);
	});

	for (const [path, width] of [
		['/en/', 390],
		['/en/', 1280],
		['/en/create/', 390],
		['/en/create/', 1280]
	] as const) {
		test(`${path} has one Create link at ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await open(page, path);
			await expect(page.locator('nav a[href="/en/create/"]')).toHaveCount(1);
		});
	}

	test('hidden, the button keeps its place and leaves the Tab order (NAV-13)', async ({ page }) => {
		// Home sets this attribute from the hero (NAV-14); here it is removed by hand, below the hero,
		// where the hero shows the button.
		for (const width of [1280, 390]) {
			await page.setViewportSize({ width, height: 800 });
			await open(page, '/en/');
			await showCreate(page);
			const before = await barState(page);
			await page.evaluate(() =>
				document.querySelector('.create')!.removeAttribute('data-create-shown')
			);
			await expect(page.locator('nav a.create')).toHaveCSS('visibility', 'hidden');
			const after = await barState(page);
			expect(after.items.map((item) => item.name)).toEqual(
				before.items.map((item) => item.name).filter((name) => name !== 'Create')
			);
			for (const item of after.items) {
				const same = before.items.find((b) => b.name === item.name)!;
				expect(item.left, `${item.name} at ${width} px`).toBe(same.left);
			}
			const tabbed: string[] = [];
			for (let i = 0; i < 4; i++) {
				await page.keyboard.press('Tab');
				tabbed.push(await focusedName(page));
			}
			expect(tabbed).not.toContain('Create');
		}
	});

	test('on Create the link is never hidden', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/en/create/');
		// Scripts run here too (data-js), and the Create link of the panel is still shown.
		await expect(page.locator('html')).toHaveAttribute('data-js', '');
		await expect(page.getByRole('link', { name: 'Create' })).toBeVisible();
	});
});

test.describe('widths', () => {
	for (const lang of ['en', 'id']) {
		test(`the Home bar fits on one row at every width (${lang})`, async ({ page }) => {
			await open(page, `/${lang}/`);
			// At the end of the page, where the hero buttons are out of view at every width (NAV-14).
			await page.evaluate(() =>
				window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
			);
			await expect(page.locator('nav a.create')).toBeVisible();
			for (const width of HOME_WIDTHS) {
				await page.setViewportSize({ width, height: 800 });
				const state = await barState(page);
				expectFits(state, width);
				const names = state.items.map((item) => item.name);
				// The theme toggle is always in the bar (NAV-03).
				expect(names, `toggle at ${width} px`).toContain(
					lang === 'en' ? 'Dark mode' : 'Mode gelap'
				);
				if (width < 900) {
					// Logo, Create, theme, and menu (NAV-05).
					const theme = lang === 'en' ? 'Dark mode' : 'Mode gelap';
					expect(names, `bar at ${width} px`).toEqual(['Falette', 'Create', theme, 'Menu']);
				}
				expect(state.barWidth, `bar width at ${width} px`).toBeLessThanOrEqual(1200);
			}
		});

		test(`the Create bar fits on one row at every width (${lang})`, async ({ page }) => {
			await open(page, `/${lang}/create/`);
			for (const width of CREATE_WIDTHS) {
				await page.setViewportSize({ width, height: 800 });
				const state = await barState(page);
				expectFits(state, width);
				if (width < 900) {
					expect(state.items.map((item) => item.name)).toEqual([
						'Falette',
						lang === 'en' ? 'Dark mode' : 'Mode gelap',
						'Menu'
					]);
				}
			}
		});
	}

	test('the mark stays and the name goes under 360 px (NAV-05)', async ({ page }) => {
		await open(page, '/en/');
		await page.setViewportSize({ width: 360, height: 800 });
		await expect(page.locator('nav .name')).toBeVisible();
		await page.setViewportSize({ width: 359, height: 800 });
		await expect(page.locator('nav .name')).toBeHidden();
		await expect(page.getByRole('link', { name: 'Falette' })).toBeVisible();
		await expect(page.locator('.logo svg')).toBeVisible();
	});

	test('the menu button and the links swap at 900 px', async ({ page }) => {
		for (const path of ['/en/', '/en/create/']) {
			await open(page, path);
			await page.setViewportSize({ width: 899, height: 800 });
			await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
			await expect(page.locator('nav').getByRole('link', { name: 'Preview' })).toBeHidden();
			await page.setViewportSize({ width: 900, height: 800 });
			await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
			await expect(page.locator('nav').getByRole('link', { name: 'Preview' })).toBeVisible();
		}
	});
});

test.describe('height and padding of the bar', () => {
	const bar = async (page: Page) => {
		const state = await barState(page);
		const wrapper = await page.evaluate(() => {
			const style = getComputedStyle(document.querySelector('[data-page]')!);
			return {
				height: style.getPropertyValue('--navbar-height').trim(),
				pad: style.getPropertyValue('--navbar-pad').trim()
			};
		});
		return { ...state, wrapper };
	};

	test('Home: 72 px at every width, padding 16 px under 380 px and 24 px from 900 to 959 px', async ({
		page
	}) => {
		await open(page, '/en/');
		const expected: [number, number][] = [
			[320, 16],
			[359, 16],
			[379, 16],
			[380, 32],
			[767, 32],
			[768, 32],
			[899, 32],
			[900, 24],
			[959, 24],
			[960, 32],
			[1280, 32],
			[2560, 32]
		];
		for (const [width, padding] of expected) {
			await page.setViewportSize({ width, height: 800 });
			const state = await bar(page);
			expect(state.navHeight, `height at ${width} px`).toBe(72);
			expect(state.padLeft, `padding at ${width} px`).toBe(padding);
			expect(state.wrapper.height, `--navbar-height at ${width} px`).toBe('72px');
		}
	});

	test('Create: 56 px with 16 px padding under 1024 px, 72 px with 32 px from there', async ({
		page
	}) => {
		await open(page, '/en/create/');
		const expected: [number, number, number][] = [
			[390, 56, 16],
			[900, 56, 16],
			[1023, 56, 16],
			[1024, 72, 32],
			[1280, 72, 32]
		];
		for (const [width, height, padding] of expected) {
			await page.setViewportSize({ width, height: 800 });
			const state = await bar(page);
			expect(state.navHeight, `height at ${width} px`).toBe(height);
			expect(state.padLeft, `padding at ${width} px`).toBe(padding);
			expect(state.wrapper.height, `--navbar-height at ${width} px`).toBe(`${height}px`);
		}
	});

	test('the content is at most 1200 px wide on Home and 1440 px on Create', async ({ page }) => {
		await page.setViewportSize({ width: 2560, height: 800 });
		await open(page, '/en/');
		expect((await barState(page)).barWidth).toBe(1200);
		await open(page, '/en/create/');
		expect((await barState(page)).barWidth).toBe(1440);
	});

	test('Create from 900 to 1023 px shows the links in the bar, without a menu button', async ({
		page
	}) => {
		await open(page, '/en/create/');
		for (const width of [900, 1023]) {
			await page.setViewportSize({ width, height: 800 });
			const names = (await barState(page)).items.map((item) => item.name);
			expect(names, `${width} px`).toEqual([
				'Falette',
				'Create',
				'Preview',
				'Patterns',
				'Features',
				'FAQ',
				'Language: English',
				'Dark mode'
			]);
		}
	});
});

test.describe('skip link (HOME-22)', () => {
	test('is the first stop, shows over the bar, and moves focus to the content', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/en/');
		const skip = page.getByRole('link', { name: 'Skip to content' });
		expect((await skip.boundingBox())!.y).toBeLessThan(0);
		await page.keyboard.press('Tab');
		await expect(skip).toBeFocused();
		const box = (await skip.boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.height).toBe(44);
		await page.keyboard.press('Enter');
		await expect(page.locator('main')).toBeFocused();
		await expect(page.locator('main')).toHaveAttribute('id', 'main');
	});

	test('is in Indonesian and points to #main on Create too', async ({ page }) => {
		await open(page, '/id/create/');
		await expect(page.getByRole('link', { name: 'Lewati ke isi' })).toHaveAttribute(
			'href',
			'#main'
		);
	});

	for (const [name, viewport] of [
		['desktop', { width: 1280, height: 800 }],
		['phone', { width: 390, height: 844 }]
	] as const) {
		test(`on Create (${name}) it moves focus to <main id="main"> and leaves the design in the address`, async ({
			page
		}) => {
			await page.setViewportSize(viewport);
			await open(page, '/en/create/');
			// Create completes the hash after loading; the design it wrote is what must survive the link.
			await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/^#v=1&p=\w+&s=/);
			const written = await page.evaluate(() => location.hash);
			const skip = page.getByRole('link', { name: 'Skip to content' });
			await page.keyboard.press('Tab');
			await expect(skip).toBeFocused();
			expect((await skip.boundingBox())!.y).toBeGreaterThanOrEqual(0);
			await page.keyboard.press('Enter');
			const main = page.locator('main');
			await expect(main).toHaveAttribute('id', 'main');
			await expect(main).toBeFocused();
			// The link makes the address `#main`; Create puts its own hash back, and focus stays on <main>.
			await expect.poll(() => page.evaluate(() => location.hash)).toBe(written);
			await expect(main).toBeFocused();
		});
	}
});

test.describe('menu panel under 900 px (NAV-05, NAV-06)', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	const panel = (page: Page) => page.locator('#nav-panel');
	const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu' });

	test('the menu button opens a panel with the four links and the language menu', async ({
		page
	}) => {
		await open(page, '/en/');
		await expect(panel(page)).toBeHidden();
		await menuButton(page).click();
		await expect(panel(page)).toBeVisible();
		const names = await panel(page)
			.locator('a, button')
			.evaluateAll((items) =>
				items.map((el) => el.getAttribute('aria-label') ?? el.textContent!.trim())
			);
		// Home keeps Create in the bar and does not repeat it here.
		expect(names).toEqual(['Preview', 'Patterns', 'Features', 'FAQ', 'Language: English']);
	});

	test('on Create the panel starts with Create, the link of the active page', async ({ page }) => {
		await open(page, '/id/create/');
		await menuButton(page).click();
		const first = panel(page).locator('a').first();
		await expect(first).toHaveText('Create');
		await expect(first).toHaveAttribute('aria-current', 'page');
		expect(await css(page, '#nav-panel a[aria-current]', 'text-decoration-line')).toBe('underline');
	});

	test('the panel lies over the page, under the bar, and does not push the content', async ({
		page
	}) => {
		for (const [path, height] of [
			['/en/', 72],
			['/en/create/', 56]
		] as const) {
			await open(page, path);
			const before = (await page.locator('main').boundingBox())!;
			await menuButton(page).click();
			const box = (await panel(page).boundingBox())!;
			expect(box.y, path).toBe(height);
			expect(box.x, path).toBe(0);
			expect(box.width, path).toBe(390);
			expect((await page.locator('main').boundingBox())!.y, path).toBe(before.y);
			await page.keyboard.press('Escape');
		}
	});

	test('the panel stays under the bar after the page has scrolled', async ({ page }) => {
		await open(page, '/en/');
		await makeTall(page);
		await page.evaluate(() => window.scrollTo(0, 600));
		await menuButton(page).click();
		expect((await panel(page).boundingBox())!.y).toBe(72);
		expect((await page.locator('nav').boundingBox())!.y).toBe(0);
	});

	test('the browser styles of a popover are reset, in both themes', async ({ page }) => {
		for (const [scheme, text, background] of [
			['light', 'rgb(0, 0, 0)', 'rgb(255, 255, 255)'],
			['dark', 'rgb(255, 255, 255)', 'rgb(0, 0, 0)']
		] as const) {
			await page.emulateMedia({ colorScheme: scheme });
			await open(page, '/en/');
			await menuButton(page).click();
			expect(await css(page, '#nav-panel', 'color'), scheme).toBe(text);
			expect(await css(page, '#nav-panel', 'background-color'), scheme).toBe(background);
			expect(await css(page, '#nav-panel', 'border-left-width'), scheme).toBe('0px');
			// The line between the bar and the panel is the 4 px of the bar and nothing more.
			expect(await css(page, '#nav-panel', 'border-top-width'), scheme).toBe('0px');
			expect(await css(page, '#nav-panel', 'padding-left'), scheme).toBe('32px');
			expect(await css(page, '#nav-panel', 'border-bottom-width'), scheme).toBe('4px');
			await page.keyboard.press('Escape');
		}
	});

	test('the open panel can be reached by keyboard and Esc closes it', async ({ page }) => {
		await open(page, '/en/');
		await menuButton(page).focus();
		await page.keyboard.press('Enter');
		await expect(panel(page)).toBeVisible();
		await page.keyboard.press('Tab');
		await expect(page.locator('nav').getByRole('link', { name: 'Preview' })).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(panel(page)).toBeHidden();
		await expect(menuButton(page)).toBeFocused();
	});

	test('a press outside closes the panel', async ({ page }) => {
		await open(page, '/en/');
		await menuButton(page).click();
		await page.mouse.click(200, 700);
		await expect(panel(page)).toBeHidden();
	});

	test('following a link to another page closes it', async ({ page }) => {
		await open(page, '/en/create/');
		await menuButton(page).click();
		await page.locator('nav').getByRole('link', { name: 'Preview' }).click();
		await page.waitForURL(/\/en\/#preview$/);
		await expect(panel(page)).toBeHidden();
	});

	test('following a link on the same page closes it, also the second time', async ({ page }) => {
		await open(page, '/en/');
		for (let i = 0; i < 2; i++) {
			await menuButton(page).click();
			await page.locator('nav').getByRole('link', { name: 'Preview' }).click();
			await expect(page).toHaveURL(/\/en\/#preview$/);
			await expect(panel(page)).toBeHidden();
		}
	});

	test('widening the window past 900 px closes the panel and shows the bar', async ({ page }) => {
		await open(page, '/en/');
		await menuButton(page).click();
		await expect(panel(page)).toBeVisible();
		await page.setViewportSize({ width: 1000, height: 800 });
		await expect(page.locator('#nav-panel:popover-open')).toHaveCount(0);
		await expect(page.locator('nav').getByRole('link', { name: 'Preview' })).toBeVisible();
		await expect(menuButton(page)).toBeHidden();
		expectFits(await barState(page), 1000);
	});

	test('aria-expanded follows the panel, and is not in the prerendered HTML', async ({
		page,
		request
	}) => {
		const source = await (await request.get('/en/')).text();
		expect(source).not.toContain('aria-expanded');
		expect(source).not.toContain('aria-pressed');
		await open(page, '/en/');
		await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
		await menuButton(page).click();
		await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
		await page.keyboard.press('Escape');
		await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
	});

	test('aria-expanded starts from the real state when the button was used before the page ran', async ({
		page
	}) => {
		// The panel opens without JavaScript, and its toggle event is gone by the time the page runs.
		let released = false;
		const held: Route[] = [];
		await page.route(/\/_app\/.*\.js$/, (route) => {
			if (released) void route.continue();
			else held.push(route);
		});
		await page.goto('/en/', { waitUntil: 'domcontentloaded' });
		await menuButton(page).click();
		await expect(panel(page)).toBeVisible();
		await expect(menuButton(page)).not.toHaveAttribute('aria-expanded', /.*/);
		released = true;
		await Promise.all(held.map((route) => route.continue()));
		await expect(page.locator('nav button[aria-pressed]')).toHaveCount(1);
		await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
		await expect(panel(page)).toBeVisible();
	});

	test('Back and Forward close it, so it does not stay on top of the other page', async ({
		page
	}) => {
		// Create writes the design into the hash, so its address ends in one after a moment (SHR-01).
		const create = /\/en\/create\/(#.*)?$/;
		await open(page, '/en/');
		// The hero's Create: the navbar one is hidden while the hero buttons are in view (NAV-14).
		await page.locator('.hero').getByRole('link', { name: 'Create' }).click();
		await expect(page).toHaveURL(create);
		await menuButton(page).click();
		await expect(panel(page)).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL(/\/en\/$/);
		await expect(panel(page)).toBeHidden();
		await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
		await page.goForward();
		await expect(page).toHaveURL(create);
		await expect(panel(page)).toBeHidden();
	});

	test('the ring of the first link fits in the panel, which scrolls and would cut it', async ({
		page
	}) => {
		for (const path of ['/en/', '/en/create/']) {
			await open(page, path);
			await menuButton(page).focus();
			await page.keyboard.press('Enter');
			await page.keyboard.press('Tab');
			const room = await page.evaluate(() => {
				const link = document.activeElement as HTMLElement;
				const host = document.getElementById('nav-panel')!;
				const ring = getComputedStyle(link);
				return {
					inside: host.contains(link),
					above:
						link.getBoundingClientRect().top - host.getBoundingClientRect().top - host.clientTop,
					ring: parseFloat(ring.outlineOffset) + parseFloat(ring.outlineWidth)
				};
			});
			expect(room.inside, path).toBe(true);
			expect(room.above, path).toBeGreaterThanOrEqual(room.ring);
			await page.keyboard.press('Escape');
		}
	});

	test('the accessibility tree reports the panel as expanded', async ({ page, browserName }) => {
		test.skip(
			browserName !== 'chromium',
			'The accessibility tree is read through the Chromium protocol'
		);
		await open(page, '/en/');
		const session = await page.context().newCDPSession(page);
		await session.send('Accessibility.enable');
		const expanded = async () => {
			const { nodes } = await session.send('Accessibility.getFullAXTree');
			const node = nodes.find((n) => n.role?.value === 'button' && n.name?.value === 'Menu');
			return node?.properties?.find((p) => p.name === 'expanded')?.value.value;
		};
		expect(await expanded()).toBe(false);
		await menuButton(page).click();
		expect(await expanded()).toBe(true);
	});
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

	test('the menu button still opens the panel (NAV-05)', async ({ page }) => {
		await page.goto('/en/');
		await expect(page.locator('#nav-panel')).toBeHidden();
		await page.getByRole('button', { name: 'Menu' }).click();
		await expect(page.locator('#nav-panel')).toBeVisible();
		await expect(page.locator('nav').getByRole('link', { name: 'Preview' })).toBeVisible();
	});
});

test.describe('theme toggle (NAV-03, THM-03, THM-05)', () => {
	test('has a fixed name, aria-pressed follows the theme, and the choice is stored', async ({
		page
	}) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await open(page, '/en/');
		const toggle = page.getByRole('button', { name: 'Dark mode' });
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await toggle.click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await expect(toggle).toHaveAccessibleName('Dark mode');
		expect(await page.evaluate(() => localStorage.getItem('falette:theme'))).toBe('dark');
		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await page.getByRole('button', { name: 'Dark mode' }).click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
		expect(await page.evaluate(() => localStorage.getItem('falette:theme'))).toBe('light');
	});

	test('is named "Mode gelap" on Indonesian pages', async ({ page }) => {
		await open(page, '/id/');
		await expect(page.getByRole('button', { name: 'Mode gelap' })).toBeVisible();
	});

	test('shows the sun in the light theme and the moon in the dark theme', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await open(page, '/en/');
		await expect(page.locator('.sun')).toBeVisible();
		await expect(page.locator('.moon')).toBeHidden();
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect(page.locator('.sun')).toBeHidden();
		await expect(page.locator('.moon')).toBeVisible();
	});

	test('still switches the theme when the browser refuses to store the choice (THM-03)', async ({
		page
	}) => {
		// The theme flips before it is stored, so the page changing is not proof of the try/catch: an
		// uncaught SecurityError in the click handler is.
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		await page.addInitScript(() => {
			Storage.prototype.setItem = () => {
				throw new DOMException('blocked', 'SecurityError');
			};
		});
		await page.emulateMedia({ colorScheme: 'light' });
		await open(page, '/en/');
		const toggle = page.getByRole('button', { name: 'Dark mode' });
		await toggle.click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await toggle.click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		expect(errors).toEqual([]);
	});

	test('follows the system until a choice is made', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await open(page, '/en/');
		const toggle = page.getByRole('button', { name: 'Dark mode' });
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		// A click is a choice: the system setting no longer changes the theme or the button.
		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await page.emulateMedia({ colorScheme: 'light' });
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
	});

	test('is always in the bar, at every width', async ({ page }) => {
		await open(page, '/en/');
		for (const width of [320, 390, 900, 1280]) {
			await page.setViewportSize({ width, height: 800 });
			await expect(page.getByRole('button', { name: 'Dark mode' })).toBeVisible();
		}
	});
});

test.describe('focus (NAV-06)', () => {
	test('every control shows a 3 px ring in the focus colour', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.emulateMedia({ colorScheme: 'light' });
		await open(page, '/en/');
		await showCreate(page);
		for (let i = 0; i < 9; i++) {
			await page.keyboard.press('Tab');
			const ring = await page.evaluate(() => {
				const style = getComputedStyle(document.activeElement!);
				return {
					name:
						document.activeElement!.getAttribute('aria-label') ??
						document.activeElement!.textContent!.trim(),
					style: style.outlineStyle,
					width: style.outlineWidth,
					color: style.outlineColor
				};
			});
			expect(ring.style, ring.name).toBe('solid');
			expect(ring.width, ring.name).toBe('3px');
			// --color-focus in the light theme, #0057b8.
			expect(ring.color, ring.name).toBe('rgb(0, 87, 184)');
		}
	});

	test('the ring is 8 px off the Create button and 2 px off the other controls on Home', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/en/');
		await showCreate(page);
		await tabTo(page, 'Create');
		expect(await css(page, 'nav a.create', 'outline-offset')).toBe('8px');
		await tabTo(page, 'Dark mode');
		expect(await css(page, 'nav button[aria-pressed]', 'outline-offset')).toBe('2px');
	});

	test('the 56 px bar keeps the ring 1 px off the control, so it fits', async ({ page }) => {
		await open(page, '/en/create/');
		for (const [width, offset] of [
			[390, '1px'],
			[1023, '1px'],
			[1024, '2px']
		] as const) {
			await page.setViewportSize({ width, height: 800 });
			await open(page, '/en/create/');
			await tabTo(page, 'Dark mode');
			expect(await css(page, 'nav button[aria-pressed]', 'outline-offset'), `${width} px`).toBe(
				offset
			);
		}
		await page.setViewportSize({ width: 390, height: 800 });
		const toggle = (await page.getByRole('button', { name: 'Dark mode' }).boundingBox())!;
		// 3 px ring + 1 px offset must stay inside the viewport and above the 4 px line.
		expect(toggle.y - 4).toBeGreaterThanOrEqual(0);
		expect(toggle.y + toggle.height + 4).toBeLessThanOrEqual(52);
	});

	test('forced colours: the active link stays underlined and a pressed toggle gets an outline', async ({
		page
	}) => {
		await page.emulateMedia({ forcedColors: 'active' });
		await page.setViewportSize({ width: 1280, height: 800 });
		await open(page, '/en/create/');
		expect(await css(page, 'nav .link[aria-current]', 'text-decoration-line')).toBe('underline');
		await page.getByRole('button', { name: 'Dark mode' }).click();
		expect(await css(page, 'nav button[aria-pressed]', 'outline-style')).toBe('solid');
		expect(await css(page, 'nav button[aria-pressed]', 'outline-width')).toBe('3px');
		expect(await css(page, 'nav button[aria-pressed]', 'outline-offset')).toBe('-3px');
	});
});

test.describe('focus in forced colours (NAV-06, THM-06)', () => {
	// A pressed toggle is marked by an outline inside its edge; its focus ring has to differ from it.
	for (const [path, width, offset] of [
		['/en/', 1280, '2px'],
		['/en/create/', 390, '1px']
	] as const) {
		test(`the pressed theme toggle has its focus ring off the mark at ${width} px on ${path}`, async ({
			page
		}) => {
			await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
			await page.setViewportSize({ width, height: 800 });
			await open(page, path);
			await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
				'aria-pressed',
				'true'
			);
			await tabTo(page, 'Dark mode');
			expect(await css(page, 'nav button[aria-pressed]', 'outline-style')).toBe('solid');
			expect(await css(page, 'nav button[aria-pressed]', 'outline-width')).toBe('3px');
			expect(await css(page, 'nav button[aria-pressed]', 'outline-offset')).toBe(offset);
		});
	}
});

test.describe('prerendered HTML', () => {
	for (const path of ['/en/', '/id/', '/en/create/', '/id/create/']) {
		test(`${path} has no style attribute and one nav (T2, NAV-06)`, async ({ request }) => {
			const source = await (await request.get(path)).text();
			expect(source).not.toMatch(/\sstyle=/);
			expect(source.match(/<nav[\s>]/g)).toHaveLength(1);
			expect(source).toMatch(/<nav[^>]* aria-label="(Main|Utama)"/);
			// The bar has no heading, so the page keeps its own single h1.
			expect(source.match(/<h1[\s>]/g)).toHaveLength(1);
		});
	}
});
