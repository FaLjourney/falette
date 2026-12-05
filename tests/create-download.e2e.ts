import { readFile } from 'node:fs/promises';
import type { Locator, Page } from '@playwright/test';
import { exportFileName } from '../src/lib/export/filename';
import { allPresets } from './fixtures/presets';
import { expect, test } from './helpers/site';

// Browser tests of Download on Create (EXP-01, EXP-04, EXP-05, EXP-06, EXP-07), written from
// docs/laporan/fase-1b/04-tata-letak-create/rencana.md.

const PREVIEW = 'section[aria-label="Preview"]';
const PARAMS = 'pal=81b29a.f2cc8f.e07a5f.3d405b&bg=auto&m=pair&x=layers:5,curve:0.6,focus:0.5';

async function hashParams(page: Page): Promise<Record<string, string>> {
	const hash = await page.evaluate(() => location.hash);
	return Object.fromEntries(new URLSearchParams(hash.slice(1)));
}

async function openCreate(page: Page, path: string, hash: string) {
	await page.goto(`${path}#${hash}`);
	await expect(page.locator(`${PREVIEW} figure img`)).toHaveCount(2);
	await expect.poll(async () => 'x' in (await hashParams(page))).toBe(true);
}

/** Width and height from the IHDR chunk of a PNG file. */
function pngSize(file: Buffer) {
	expect(file.subarray(1, 4).toString('latin1')).toBe('PNG');
	return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
}

/** iOS Safari's canvas limit (16.7 MP), on the main thread where the size check runs (EXP-06). */
const safariCanvasLimit = (page: Page) =>
	page.addInitScript(() => {
		const original = HTMLCanvasElement.prototype.getContext;
		HTMLCanvasElement.prototype.getContext = function (
			this: HTMLCanvasElement,
			...args: Parameters<HTMLCanvasElement['getContext']>
		) {
			return this.width * this.height > 16_777_216 ? null : original.apply(this, args);
		} as HTMLCanvasElement['getContext'];
	});

/**
 * The message shows the warning icon of the Notice component beside its words, hidden from screen
 * readers, drawn in the ink of the colour field (README Notice: "always with an icon and words").
 */
async function expectWarningIcon(message: Locator) {
	const icon = message.locator('svg');
	await expect(icon).toHaveCount(1);
	await expect(icon).toHaveAttribute('aria-hidden', 'true');
	expect(
		await icon.locator('path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')))
	).toEqual(['M9 2.5l7 12.5H2Z', 'M9 7.5v3.5M9 13v.2']);
	expect(
		await icon.evaluate((svg) => {
			const style = getComputedStyle(svg);
			const ink = getComputedStyle(svg.closest('.message')!).color;
			return {
				size: [svg.getAttribute('width'), svg.getAttribute('height')],
				stroke: style.stroke === ink,
				width: style.strokeWidth,
				join: style.strokeLinejoin,
				ink
			};
		})
	).toEqual({ size: ['18', '18'], stroke: true, width: '2px', join: 'miter', ink: 'rgb(0, 0, 0)' });
}

const download = (page: Page, lang: 'en' | 'id' = 'en') =>
	page.getByRole('button', { name: lang === 'en' ? 'Download PNG' : 'Unduh PNG' });

test.describe('Download PNG (EXP-01, EXP-04, EXP-05)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	const cases = [
		{ hash: 'p=arcs&s=42&d=ios-63', pattern: 'arcs', seed: '42', size: allPresets['ios-63'] },
		{ hash: 'p=hills&s=7&d=mba-13', pattern: 'hills', seed: '7', size: allPresets['mba-13'] },
		{
			hash: 'p=waves&s=9&w=1000&h=1500',
			pattern: 'waves',
			seed: '9',
			size: { width: 1000, height: 1500 }
		}
	];

	for (const { hash, pattern, seed, size } of cases) {
		test(`${hash}: a PNG of exactly the design's size, light, under the EXP-05 name`, async ({
			page
		}) => {
			await openCreate(page, '/en/create/', `${hash}&${PARAMS}`);
			const [file] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
			expect(file.suggestedFilename()).toBe(
				exportFileName({
					pattern,
					variant: 'light',
					width: size.width,
					height: size.height,
					seed,
					format: 'png'
				})
			);
			expect(pngSize(await readFile((await file.path())!))).toEqual({
				width: size.width,
				height: size.height
			});
			await expect(download(page)).not.toHaveAttribute('aria-disabled');
		});
	}
});

test.describe('while the PNG is made (EXP-07)', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('the button says Preparing…, is aria-disabled, ignores presses, and the page responds', async ({
		page
	}) => {
		// Holds the PNG back until the test lets it go, so the busy state can be read.
		await page.addInitScript(() => {
			const original = window.createImageBitmap;
			const gate = new Promise<void>((resolve) => {
				(window as unknown as { __release: () => void }).__release = resolve;
			});
			window.createImageBitmap = (async (...args: Parameters<typeof createImageBitmap>) => {
				await gate;
				return original(...args);
			}) as typeof createImageBitmap;
		});
		await openCreate(page, '/en/create/', `p=arcs&s=42&d=ios-63&${PARAMS}`);
		let downloads = 0;
		page.on('download', () => (downloads += 1));
		await download(page).click();
		const busy = page.getByRole('button', { name: 'Preparing…' });
		await expect(busy).toHaveAttribute('aria-disabled', 'true');
		await expect(busy.locator('svg')).toHaveCount(0);
		// Playwright waits for an aria-disabled button to turn on, so the press is forced.
		await busy.click({ force: true });
		// The page still responds: Shuffle works meanwhile.
		const seed = (await hashParams(page)).s;
		await page.getByRole('button', { name: 'Shuffle' }).click();
		await expect.poll(async () => (await hashParams(page)).s).not.toBe(seed);
		const done = page.waitForEvent('download');
		await page.evaluate(() => (window as unknown as { __release: () => void }).__release());
		await done;
		await expect(download(page)).toBeVisible();
		await expect(download(page)).not.toHaveAttribute('aria-disabled');
		await page.waitForTimeout(300);
		expect(downloads).toBe(1);
	});

	for (const lang of ['en', 'id'] as const) {
		test(`/${lang}/: a PNG that cannot be made shows the alert in the open Export row, and Download stays on`, async ({
			page
		}) => {
			await page.addInitScript(() => {
				Object.defineProperty(window, 'Worker', { value: undefined });
				HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback) {
					callback(null);
				};
			});
			await openCreate(page, `/${lang}/create/`, `p=arcs&s=42&d=ios-63&${PARAMS}`);
			await download(page, lang).click();
			const alert = page.getByRole('alert');
			await expect(alert).toBeVisible();
			await expect(alert.locator('b')).toHaveText(
				lang === 'en' ? "Couldn't create the PNG" : 'PNG gagal dibuat'
			);
			await expect(alert.locator('span')).toHaveText(
				lang === 'en'
					? "The browser ran out of memory or couldn't handle this size. Try a smaller size or download the SVG."
					: 'Browser kehabisan memori atau menolak ukuran ini. Coba ukuran lebih kecil atau unduh SVG.'
			);
			await expectWarningIcon(alert);
			const exportRow = page
				.getByRole('heading', { level: 2 })
				.getByRole('button', { name: lang === 'en' ? /Export/ : /Ekspor/ });
			await expect(exportRow).toHaveAttribute('aria-expanded', 'true');
			await expect(download(page, lang)).not.toHaveAttribute('aria-disabled');
		});
	}
});

test.describe('a size this browser cannot make (EXP-06)', () => {
	for (const [width, height, layout] of [
		[1280, 800, 'desktop'],
		[390, 844, 'sheet']
	] as const) {
		test(`${layout}: w=7680&h=4320 shows the status in Export, and Download is off until the size fits`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await safariCanvasLimit(page);
			await openCreate(page, '/en/create/', `p=arcs&s=42&w=7680&h=4320&${PARAMS}`);
			const status = page.getByRole('status');
			await expect(status).toBeVisible();
			await expect(status.locator('b')).toHaveText('PNG 7680 × 4320 px is too large');
			await expect(status.locator('span')).toHaveText("Exceeds this browser's PNG limit");
			await expectWarningIcon(status);
			if (layout === 'desktop') {
				await expect(
					page.getByRole('heading', { level: 2 }).getByRole('button', { name: /Export/ })
				).toHaveAttribute('aria-expanded', 'true');
			} else {
				await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible();
				// It opened itself, so focus did not move into it.
				expect(
					await page.evaluate(() => document.activeElement?.closest('dialog') ?? null)
				).toBeNull();
			}
			const button = download(page);
			await expect(button).toHaveAttribute('aria-disabled', 'true');
			await expect(button).toHaveAccessibleDescription(
				"PNG 7680 × 4320 px is too large Exceeds this browser's PNG limit"
			);
			// The off look, once the 150 ms transition from the pop look has ended.
			await expect
				.poll(() =>
					button.evaluate((element) => {
						const style = getComputedStyle(element);
						return { shadow: style.boxShadow, cursor: style.cursor };
					})
				)
				.toEqual({ shadow: 'none', cursor: 'default' });
			let downloads = 0;
			page.on('download', () => (downloads += 1));
			await button.click({ force: true });
			await page.waitForTimeout(300);
			expect(downloads).toBe(0);

			// A size that fits turns it back on.
			await page.evaluate(() => {
				location.hash = location.hash.replace('w=7680&h=4320', 'd=ios-63');
			});
			await expect(button).not.toHaveAttribute('aria-disabled');
			await expect(page.locator('#png-too-large')).toBeEmpty();
		});
	}

	for (const [width, height, layout] of [
		[1280, 800, 'desktop'],
		[390, 844, 'sheet']
	] as const) {
		test(`${layout}: while the message shows, Export can be closed and another part opened, and it stays so`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height });
			await safariCanvasLimit(page);
			await openCreate(page, '/en/create/', `p=arcs&s=42&w=7680&h=4320&${PARAMS}`);
			await expect(page.getByRole('status')).toContainText('is too large');
			if (layout === 'desktop') {
				const rows = page.getByRole('heading', { level: 2 }).getByRole('button');
				await rows.filter({ hasText: 'Export' }).click();
				await expect(rows.filter({ hasText: 'Export' })).toHaveAttribute('aria-expanded', 'false');
				await rows.filter({ hasText: 'Color' }).click();
				await page.waitForTimeout(200);
				await expect(rows.filter({ hasText: 'Color' })).toHaveAttribute('aria-expanded', 'true');
				await expect(rows.filter({ hasText: 'Export' })).toHaveAttribute('aria-expanded', 'false');
			} else {
				await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();
				await page.waitForTimeout(200);
				await expect(page.getByRole('dialog')).toBeHidden();
				await page.locator('[data-card="device"]').click();
				await page.waitForTimeout(200);
				await expect(page.getByRole('dialog', { name: 'Device' })).toBeVisible();
			}
			// Download stays off and keeps its description meanwhile.
			await expect(download(page)).toHaveAttribute('aria-disabled', 'true');
			await expect(download(page)).toHaveAccessibleDescription(/is too large/);
		});
	}

	test('desk-5k (14.7 MP) fits under the same limit', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await safariCanvasLimit(page);
		await openCreate(page, '/en/create/', `p=arcs&s=42&d=desk-5k&${PARAMS}`);
		await expect(download(page)).not.toHaveAttribute('aria-disabled');
		await expect(page.locator('#png-too-large')).toBeEmpty();
	});
});
