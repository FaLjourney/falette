import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('Home tanpa pelanggaran aksesibilitas serius/kritis (axe)', async ({ page }) => {
	await page.goto('/');
	const results = await new AxeBuilder({ page }).analyze();
	const serious = results.violations.filter(
		(v) => v.impact === 'serious' || v.impact === 'critical'
	);
	expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
});
