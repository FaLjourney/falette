import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { SITE_PAGES, expect, inlineSource, open, test } from './helpers/site';

// WCAG 2.2 AA (NFR Aksesibilitas, THM-06) on every page, in both website themes.
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const redirects = ['/', '/create/'];
const LANGUAGE_PAGES = ['/en/', '/id/', '/en/create/', '/id/create/'];

async function expectNoViolations(page: Page) {
	const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
	expect(violations).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`${colorScheme} theme`, () => {
		test.use({ colorScheme });

		for (const path of SITE_PAGES.filter((path) => !redirects.includes(path))) {
			test(`${path} passes axe`, async ({ page }) => {
				await page.goto(path);
				await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
				const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
				expect(violations).toEqual([]);
			});
		}

		// The navbar in the states a visitor can open (NAV-05, NAV-09): axe only sees what is on screen.
		for (const path of LANGUAGE_PAGES) {
			test(`${path} passes axe at 390 px, with the menu panel open and with its language list open`, async ({
				page
			}) => {
				await page.setViewportSize({ width: 390, height: 844 });
				await open(page, path);
				await expectNoViolations(page);
				await page.getByRole('button', { name: 'Menu' }).click();
				await expect(page.locator('#nav-panel')).toBeVisible();
				await expectNoViolations(page);
				await page.locator('[aria-haspopup="listbox"]').click();
				await expect(page.getByRole('listbox')).toBeVisible();
				await expectNoViolations(page);
			});

			test(`${path} passes axe at 1280 px with the language list open`, async ({ page }) => {
				await page.setViewportSize({ width: 1280, height: 800 });
				await open(page, path);
				await page.locator('[aria-haspopup="listbox"]').click();
				await expect(page.getByRole('listbox')).toBeVisible();
				await expectNoViolations(page);
			});
		}

		// axe cannot run with JavaScript off, so the redirect pages are served as visitors without
		// JavaScript see them: no redirect, and the <noscript> links shown.
		for (const path of redirects) {
			test(`${path} as seen without JavaScript passes axe`, async ({ page, request }) => {
				const source = await (await request.get(path)).text();
				const redirect = `<script>${inlineSource('lang-redirect')}</script>`;
				expect(source).toContain(redirect);
				const body = source
					.replace(redirect, '')
					.replace('<noscript>', '<div>')
					.replace('</noscript>', '</div>');
				await page.route(`**${path}`, (route) => route.fulfill({ contentType: 'text/html', body }));
				await page.goto(path);
				await expect(page.getByRole('link')).toHaveCount(2);
				const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
				expect(violations).toEqual([]);
			});
		}
	});
}
