import type { Page } from '@playwright/test';
import { expect, open, test } from './helpers/site';

// The language menu of the navbar (NAV-09, NAV-10). It is one component with two looks: inline in the
// bar from 900 px, and inside the menu panel under it.

const SIZES = [
	{ name: 'bar', viewport: { width: 1280, height: 800 } },
	{ name: 'panel', viewport: { width: 390, height: 844 } }
] as const;

/** Opens the menu panel when the page is narrow; the language menu is inside it. */
async function reveal(page: Page) {
	const menu = page.getByRole('button', { name: 'Menu' });
	if (await menu.isVisible()) await menu.click();
}

const languageButton = (page: Page, label: string) => page.getByRole('button', { name: label });

/** A design as Create writes it. Create completes any other hash on load (SHR-01), so a test that
 * follows the hash across a language switch starts from one that is already complete. */
const DESIGN =
	'v=1&p=waves&s=77&pal=e07a5f.3d405b.81b29a&bg=auto&m=pair&d=ios-63&x=layers:6,amplitude:0.4,frequency:2';

/** Opens Create with a complete hash and waits until Create has settled on it. */
async function openCreate(page: Page, path: string, hash = DESIGN) {
	await open(page, `${path}#${hash}`);
	await expect.poll(() => page.evaluate(() => location.hash)).toBe(`#${hash}`);
}

for (const { name, viewport } of SIZES) {
	test.describe(`in the ${name}`, () => {
		test.use({ viewport });

		test('names the active language in its own language and lists both (NAV-09)', async ({
			page
		}) => {
			await open(page, '/id/');
			await reveal(page);
			const button = languageButton(page, 'Bahasa: Bahasa Indonesia');
			await expect(button.locator('.current')).toHaveText('Bahasa Indonesia');
			await expect(button).toHaveAttribute('aria-haspopup', 'listbox');
			await expect(button).toHaveAttribute('aria-expanded', 'false');
			await expect(page.getByRole('listbox')).toHaveCount(0);
			await button.click();
			await expect(button).toHaveAttribute('aria-expanded', 'true');
			const list = page.getByRole('listbox', { name: 'Bahasa' });
			await expect(list.getByRole('option')).toHaveText(['English', 'Bahasa Indonesia']);
			await expect(list.getByRole('option', { name: 'Bahasa Indonesia' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await expect(list.getByRole('option', { name: 'English' })).toHaveAttribute(
				'aria-selected',
				'false'
			);
		});

		test('the button is as wide in English as in Indonesian', async ({ page }) => {
			const widths: number[] = [];
			for (const path of ['/en/', '/id/']) {
				await open(page, path);
				await reveal(page);
				widths.push((await page.locator('[aria-haspopup="listbox"]').boundingBox())!.width);
			}
			expect(widths[0]).toBe(widths[1]);
		});

		test('opens with the arrow keys onto the current language, and Enter or Space picks', async ({
			page
		}) => {
			await open(page, '/en/');
			await reveal(page);
			const button = languageButton(page, 'Language: English');
			await button.focus();
			await page.keyboard.press('ArrowDown');
			await expect(page.getByRole('option', { name: 'English' })).toBeFocused();
			await page.keyboard.press('ArrowDown');
			await expect(page.getByRole('option', { name: 'Bahasa Indonesia' })).toBeFocused();
			await page.keyboard.press('ArrowDown');
			await expect(page.getByRole('option', { name: 'Bahasa Indonesia' })).toBeFocused();
			await page.keyboard.press('Home');
			await expect(page.getByRole('option', { name: 'English' })).toBeFocused();
			await page.keyboard.press('End');
			await expect(page.getByRole('option', { name: 'Bahasa Indonesia' })).toBeFocused();
			await page.keyboard.press('ArrowUp');
			await expect(page.getByRole('option', { name: 'English' })).toBeFocused();
			await page.keyboard.press('End');
			await page.keyboard.press('Enter');
			await expect(page).toHaveURL(/\/id\/$/);
			await expect(languageButton(page, 'Bahasa: Bahasa Indonesia')).toBeFocused();

			await page.keyboard.press('ArrowUp');
			await page.keyboard.press('Home');
			await page.keyboard.press('Space');
			await expect(page).toHaveURL(/\/en\/$/);
			await expect(languageButton(page, 'Language: English')).toBeFocused();
		});

		test('Enter and Space on the button open the list', async ({ page }) => {
			await open(page, '/en/');
			await reveal(page);
			const button = languageButton(page, 'Language: English');
			for (const key of ['Enter', 'Space']) {
				await button.focus();
				await page.keyboard.press(key);
				await expect(page.getByRole('option', { name: 'English' })).toBeFocused();
				await page.keyboard.press('Escape');
				await expect(page.getByRole('listbox')).toHaveCount(0);
			}
		});

		test('Esc closes the list and returns focus to the button, without changing anything', async ({
			page
		}) => {
			await open(page, '/en/');
			await reveal(page);
			const button = languageButton(page, 'Language: English');
			await button.click();
			await page.keyboard.press('ArrowDown');
			await page.keyboard.press('Escape');
			await expect(page.getByRole('listbox')).toHaveCount(0);
			await expect(button).toBeFocused();
			await expect(page).toHaveURL(/\/en\/$/);
		});

		test('Tab and a press outside close the list', async ({ page }) => {
			await open(page, '/en/');
			await reveal(page);
			const button = languageButton(page, 'Language: English');
			await button.click();
			await page.keyboard.press('Tab');
			await expect(page.getByRole('listbox')).toHaveCount(0);
			await button.click();
			await expect(page.getByRole('listbox')).toBeVisible();
			await page.mouse.click(viewport.width - 5, viewport.height - 5);
			await expect(page.getByRole('listbox')).toHaveCount(0);
			await expect(page).toHaveURL(/\/en\/$/);
		});

		test('Tab and Shift+Tab from an open option go where they go from the closed button', async ({
			page
		}) => {
			await open(page, '/en/');
			await reveal(page);
			const button = languageButton(page, 'Language: English');
			const focused = () =>
				page.evaluate(() => {
					const el = document.activeElement as HTMLElement;
					return el.getAttribute('aria-label') ?? el.textContent!.trim();
				});
			// The list is opened with the keyboard, and the option is removed before Tab moves on: the focus
			// has to be on the button by then, or it continues from where the list was.
			const from = async (key: string, listOpen: boolean) => {
				await button.focus();
				if (listOpen) {
					await page.keyboard.press('ArrowDown');
					await expect(page.getByRole('option', { name: 'English' })).toBeFocused();
				}
				await page.keyboard.press(key);
				await expect(page.getByRole('listbox')).toHaveCount(0);
				return focused();
			};
			const back = await from('Shift+Tab', false);
			expect(back).toBe('FAQ');
			expect(await from('Shift+Tab', true)).toBe(back);
			const forward = await from('Tab', false);
			expect(await from('Tab', true)).toBe(forward);
		});

		test('every name is marked with its own language (WCAG 3.1.2)', async ({ page }) => {
			await open(page, '/id/');
			await reveal(page);
			const button = languageButton(page, 'Bahasa: Bahasa Indonesia');
			await expect(button.locator('.current')).toHaveAttribute('lang', 'id');
			await button.click();
			await expect(page.getByRole('option', { name: 'English' })).toHaveAttribute('lang', 'en');
			await expect(page.getByRole('option', { name: 'Bahasa Indonesia' })).toHaveAttribute(
				'lang',
				'id'
			);
		});

		test('a click on an option switches the language', async ({ page }) => {
			await open(page, '/en/');
			await reveal(page);
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
			await expect(page).toHaveURL(/\/id\/$/);
			await expect(page.locator('html')).toHaveAttribute('lang', 'id');
			await expect(languageButton(page, 'Bahasa: Bahasa Indonesia')).toBeFocused();
		});

		test('picking the current language keeps the page and stores the choice (NAV-10)', async ({
			page
		}) => {
			await open(page, '/en/');
			await reveal(page);
			await page.evaluate(() => localStorage.removeItem('falette:lang'));
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'English' }).click();
			await expect(page.getByRole('listbox')).toHaveCount(0);
			await expect(page).toHaveURL(/\/en\/$/);
			await expect(languageButton(page, 'Language: English')).toBeFocused();
			// An explicit choice, even of the language already shown, ends following the browser.
			expect(await page.evaluate(() => localStorage.getItem('falette:lang'))).toBe('en');
		});

		test('switching the language keeps the query, the hash, and the page, and does not reload', async ({
			page
		}) => {
			await openCreate(page, '/id/create/?a=1');
			await reveal(page);
			await page.evaluate(() => {
				(window as unknown as { marker: number }).marker = 7;
			});
			const { search, hash } = await page.evaluate(() => ({
				search: location.search,
				hash: location.hash
			}));
			await languageButton(page, 'Bahasa: Bahasa Indonesia').click();
			await page.getByRole('option', { name: 'English' }).click();
			await expect(page).toHaveURL(`/en/create/${search}${hash}`);
			expect(await page.evaluate(() => (window as unknown as { marker: number }).marker)).toBe(7);
			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
			expect(await page.evaluate(() => localStorage.getItem('falette:lang'))).toBe('en');
			await expect(languageButton(page, 'Language: English')).toBeFocused();
			await expect(page.locator('nav a[href="/en/create/"]')).toHaveCount(1);
		});

		test('a hash written with history.replaceState travels along', async ({ page }) => {
			// Another seed than the one Create wrote. replaceState fires no event, so neither Create nor
			// `page.url` knows it: only `location.hash` does, and the design in it has to survive the switch.
			const other = DESIGN.replace('s=77', 's=4242');
			await openCreate(page, '/en/create/');
			await reveal(page);
			await page.evaluate(
				(hash) => history.replaceState(history.state, '', `/en/create/#${hash}`),
				other
			);
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
			await expect(page).toHaveURL(`/id/create/#${other}`);
			// Create reads the design in the new hash and writes it back as it is; it does not put its own
			// earlier one back. Two frames for it to have done either.
			await page.evaluate(
				() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
			);
			await expect(page).toHaveURL(`/id/create/#${other}`);
			await expect(page.locator('html')).toHaveAttribute('lang', 'id');
		});

		test('the page title and the texts follow the language', async ({ page }) => {
			await open(page, '/en/');
			await reveal(page);
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
			await expect(page).toHaveURL(/\/id\/$/);
			await expect(page).toHaveTitle(/Wallpaper minimalis/);
			await expect(page.getByRole('heading', { level: 1 })).toHaveText(
				'Wallpaper minimalis dari algoritma.'
			);
			await expect(page.getByRole('navigation', { name: 'Utama' })).toBeVisible();
		});

		test('keeps the scroll position', async ({ page }) => {
			await open(page, '/en/');
			await page.evaluate(() => {
				document.querySelector<HTMLElement>('[data-page]')!.style.minHeight = '3000px';
				window.scrollTo(0, 400);
			});
			await reveal(page);
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
			await expect(page).toHaveURL(/\/id\/$/);
			expect(await page.evaluate(() => scrollY)).toBe(400);
		});

		test('still switches when the browser refuses to store the choice', async ({ page }) => {
			await page.addInitScript(() => {
				Storage.prototype.setItem = () => {
					throw new DOMException('blocked', 'SecurityError');
				};
			});
			await open(page, '/en/');
			await reveal(page);
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
			await expect(page).toHaveURL(/\/id\/$/);
		});
	});
}

test.describe('in the bar, the list lies over the page', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('the last option is hit, not the page behind it', async ({ page }) => {
		await open(page, '/en/');
		await languageButton(page, 'Language: English').click();
		const option = (await page.getByRole('option', { name: 'Bahasa Indonesia' }).boundingBox())!;
		// Content of the page that is positioned and stacked, as Create's stage and Home's sections will
		// be, laid over the option: the list has to win through the stacking of the bar. Set from script,
		// since the CSP blocks style attributes.
		const hit = await page.evaluate(({ x, y, width, height }) => {
			const cover = document.createElement('div');
			cover.dataset.testCover = '';
			Object.assign(cover.style, {
				position: 'absolute',
				zIndex: '1',
				left: `${x + scrollX}px`,
				top: `${y + scrollY}px`,
				width: `${width}px`,
				height: `${height}px`
			});
			document.body.append(cover);
			const top = document.elementFromPoint(x + width / 2, y + height / 2);
			return top?.getAttribute('role') ?? top?.tagName;
		}, option);
		expect(hit).toBe('option');
		// The list hangs from the button, right-aligned and at least as wide (NAV-09).
		const list = (await page.getByRole('listbox').boundingBox())!;
		const button = (await languageButton(page, 'Language: English').boundingBox())!;
		expect(list.x + list.width).toBeCloseTo(button.x + button.width, 0);
		expect(list.width).toBeGreaterThanOrEqual(button.width - 0.5);
	});
});

test.describe('focus ring on the selected option (NAV-06, THM-06)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	for (const scheme of ['light', 'dark'] as const) {
		test(`stands out from the fill of the selected option in the ${scheme} theme`, async ({
			page
		}) => {
			await page.emulateMedia({ colorScheme: scheme });
			await open(page, '/en/');
			await page.keyboard.press('Tab');
			await languageButton(page, 'Language: English').focus();
			await page.keyboard.press('Enter');
			const selected = page.getByRole('option', { name: 'English' });
			await expect(selected).toBeFocused();
			const { ring, fill } = await selected.evaluate((el) => {
				const style = getComputedStyle(el);
				return { ring: style.outlineColor, fill: style.backgroundColor };
			});
			const luminance = (color: string) => {
				const [r, g, b] = color
					.match(/\d+(\.\d+)?/g)!
					.slice(0, 3)
					.map(Number);
				const [lr, lg, lb] = [r, g, b].map((v) => {
					const c = v / 255;
					return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
				});
				return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
			};
			const [high, low] = [luminance(ring), luminance(fill)].sort((a, b) => b - a);
			// WCAG 1.4.11: a focus ring is a component edge and needs 3:1 against what it sits on.
			expect((high + 0.05) / (low + 0.05), `${ring} on ${fill}`).toBeGreaterThanOrEqual(3);
		});
	}

	test('in forced colours it sits outside the outline that marks the selected option', async ({
		page
	}) => {
		await page.emulateMedia({ forcedColors: 'active' });
		await open(page, '/en/');
		await languageButton(page, 'Language: English').focus();
		await page.keyboard.press('Enter');
		const selected = page.getByRole('option', { name: 'English' });
		await expect(selected).toBeFocused();
		expect(await selected.evaluate((el) => getComputedStyle(el).outlineOffset)).toBe('0px');
		// Without focus the same option is marked by the outline inside its edge.
		await page.keyboard.press('ArrowDown');
		await expect(page.getByRole('option', { name: 'Bahasa Indonesia' })).toBeFocused();
		expect(await selected.evaluate((el) => getComputedStyle(el).outlineOffset)).toBe('-3px');
	});
});

test.describe('in the menu panel', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test('switching the language does not close the panel and keeps focus on the button', async ({
		page
	}) => {
		await open(page, '/en/');
		await reveal(page);
		await languageButton(page, 'Language: English').click();
		await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
		await expect(page).toHaveURL(/\/id\/$/);
		await expect(page.locator('#nav-panel:popover-open')).toHaveCount(1);
		await expect(languageButton(page, 'Bahasa: Bahasa Indonesia')).toBeFocused();
	});

	test('Esc closes the list first and the panel second', async ({ page }) => {
		await open(page, '/en/');
		await reveal(page);
		await languageButton(page, 'Language: English').click();
		await expect(page.getByRole('listbox')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('listbox')).toHaveCount(0);
		await expect(page.locator('#nav-panel:popover-open')).toHaveCount(1);
		await page.keyboard.press('Escape');
		await expect(page.locator('#nav-panel:popover-open')).toHaveCount(0);
	});

	test('the list flows inside the panel and is not clipped', async ({ page }) => {
		await open(page, '/en/');
		await reveal(page);
		await languageButton(page, 'Language: English').click();
		const panel = (await page.locator('#nav-panel').boundingBox())!;
		const last = (await page.getByRole('option', { name: 'Bahasa Indonesia' }).boundingBox())!;
		expect(last.y + last.height).toBeLessThanOrEqual(panel.y + panel.height);
		expect(
			await page.locator('[role="listbox"]').evaluate((el) => getComputedStyle(el).position)
		).toBe('static');
	});
});
