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

		test('a click on an option switches the language', async ({ page }) => {
			await open(page, '/en/');
			await reveal(page);
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
			await expect(page).toHaveURL(/\/id\/$/);
			await expect(page.locator('html')).toHaveAttribute('lang', 'id');
			await expect(languageButton(page, 'Bahasa: Bahasa Indonesia')).toBeFocused();
		});

		test('picking the current language changes nothing', async ({ page }) => {
			await open(page, '/en/');
			await reveal(page);
			await page.evaluate(() => localStorage.removeItem('falette:lang'));
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'English' }).click();
			await expect(page.getByRole('listbox')).toHaveCount(0);
			await expect(page).toHaveURL(/\/en\/$/);
			expect(await page.evaluate(() => localStorage.getItem('falette:lang'))).toBeNull();
		});

		test('switching the language keeps the query, the hash, and the page, and does not reload', async ({
			page
		}) => {
			await open(page, '/id/create/?a=1#v=1&p=waves');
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
			await open(page, '/en/create/');
			await reveal(page);
			await page.evaluate(() => history.replaceState(history.state, '', '/en/create/#v=2&p=hills'));
			await languageButton(page, 'Language: English').click();
			await page.getByRole('option', { name: 'Bahasa Indonesia' }).click();
			await expect(page).toHaveURL('/id/create/#v=2&p=hills');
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
		const hit = await page.evaluate(
			({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('role'),
			{ x: option.x + option.width / 2, y: option.y + option.height / 2 }
		);
		expect(hit).toBe('option');
		// The list hangs from the button, right-aligned and at least as wide (NAV-09).
		const list = (await page.getByRole('listbox').boundingBox())!;
		const button = (await languageButton(page, 'Language: English').boundingBox())!;
		expect(list.x + list.width).toBeCloseTo(button.x + button.width, 0);
		expect(list.width).toBeGreaterThanOrEqual(button.width - 0.5);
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
