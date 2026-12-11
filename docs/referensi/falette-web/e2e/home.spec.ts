import { expect, test } from '@playwright/test';

test('halaman Home termuat dengan navbar dan hero', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveTitle(/Falette/);
	await expect(page.getByRole('navigation', { name: 'Utama' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Wallpaper');
});

test('CTA Create menaut ke halaman Create produksi', async ({ page }) => {
	await page.goto('/');
	const cta = page.getByRole('link', { name: 'Mulai Create →' }).first();
	await expect(cta).toHaveAttribute('href', 'https://falette.vercel.app/create/');
	await expect(page.getByRole('link', { name: 'Create — gratis' })).toHaveAttribute(
		'href',
		'https://falette.vercel.app/create/'
	);
});

test('Studio bisa ganti pola dan mode', async ({ page }) => {
	await page.goto('/#studio');
	await page.getByRole('button', { name: /Waves/ }).first().click();
	await expect(page.getByRole('button', { name: /Waves/ }).first()).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await page.getByRole('button', { name: 'Gelap', exact: true }).first().click();
	await expect(page.getByRole('button', { name: 'Gelap', exact: true }).first()).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await page.getByRole('button', { name: 'Bandingkan', exact: true }).click();
	await expect(page.getByLabel('Geser perbandingan Terang dan Gelap')).toBeVisible();
});

test('galeri menampilkan hitungan jujur dan memuat lagi', async ({ page }) => {
	await page.goto('/#galeri');
	await expect(page.getByText(/Menampilkan/)).toContainText('24');
	await expect(page.getByText(/Menampilkan/)).toContainText('100');
	await page.getByRole('button', { name: 'Muat lagi' }).click();
	await expect(page.getByText(/Menampilkan/)).toContainText('48');
});
