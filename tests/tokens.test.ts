import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');

interface Themed {
	light: string;
	dark: string;
}

interface Named<Value> {
	name: string;
	value: Value;
}

/** The parts of docs/design-system/tokens.json this test reads. */
interface DesignSystem {
	color: { tokens: Named<Themed>[] };
	type: { families: { sans: string; mono: string } };
	spacing: { tokens: Named<string>[] };
	radius: { tokens: Named<string>[] };
	shadow: { tokens: Named<Themed>[] };
}

const system = JSON.parse(
	readFileSync(new URL('../docs/design-system/tokens.json', import.meta.url), 'utf8')
) as DesignSystem;

/** Custom properties declared in the first rule with this selector. */
function tokens(selector: string): Record<string, string> {
	const start = css.indexOf(`${selector} {`);
	const body = css.slice(start, css.indexOf('}', start));
	return Object.fromEntries(
		[...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, n, v]) => [n, v])
	);
}

const lightBlock = tokens(':root');
const darkBlock = tokens(":root[data-theme='dark']");
const dark = { ...lightBlock, ...darkBlock };

/** Every color, spacing, radius, and shadow token of the design system: [property, light, dark]. */
const expected: [string, string, string][] = [
	...system.color.tokens.map((t): [string, string, string] => [
		`--${t.name}`,
		t.value.light,
		t.value.dark
	]),
	...system.spacing.tokens.map((t): [string, string, string] => [`--${t.name}`, t.value, t.value]),
	...system.radius.tokens.map((t): [string, string, string] => [`--${t.name}`, t.value, t.value]),
	...system.shadow.tokens.map((t): [string, string, string] => [
		`--${t.name}`,
		t.value.light,
		t.value.dark
	])
];

const TOKEN_PREFIX = /^--(color|space|radius|shadow)-/;

/** WCAG 2 relative luminance of `#rrggbb`. */
function luminance(hex: string): number {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
	const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (high + 0.05) / (low + 0.05);
}

/**
 * Foreground, background, and the WCAG AA minimum: 4.5 for text, 3 for component edges and focus
 * rings. These are the pairs the design system actually uses.
 */
const pairs: [string, string, number][] = [
	...['--color-bg', '--color-surface', '--color-surface-sunken', '--color-selected'].map(
		(background): [string, string, number] => ['--color-text', background, 4.5]
	),
	...['--color-bg', '--color-paper'].map((background): [string, string, number] => [
		'--color-text-body',
		background,
		4.5
	]),
	...['--color-bg', '--color-surface-sunken', '--color-selected', '--color-paper'].map(
		(background): [string, string, number] => ['--color-text-muted', background, 4.5]
	),
	['--color-on-accent', '--color-accent', 4.5],
	...['--color-bg', '--color-paper'].map((background): [string, string, number] => [
		'--color-link',
		background,
		4.5
	]),
	...['--color-on-field', '--color-on-field-body'].flatMap((foreground) =>
		['--color-coral', '--color-honey', '--color-blue', '--color-pink', '--color-mint'].map(
			(background): [string, string, number] => [foreground, background, 4.5]
		)
	),
	['--color-on-grape', '--color-grape', 4.5],
	...['--color-bg', '--color-surface-sunken', '--color-paper'].map(
		(background): [string, string, number] => ['--color-focus', background, 3]
	),
	['--color-border-strong', '--color-bg', 3],
	...['--color-bg', '--color-surface-sunken'].map((background): [string, string, number] => [
		'--color-border-control',
		background,
		3
	])
];

describe('tokens match the design system (THM-01)', () => {
	it.each(expected)('%s has the design system value in the light theme', (name, light) => {
		expect(lightBlock[name]).toBe(light);
	});

	it.each(expected)('%s has the design system value in the dark theme', (name, _light, value) => {
		expect(dark[name]).toBe(value);
	});

	it('app.css declares no color, spacing, radius, or shadow token that the design system lacks', () => {
		const declared = Object.keys(lightBlock).filter((name) => TOKEN_PREFIX.test(name));
		expect(declared.sort()).toEqual(expected.map(([name]) => name).sort());
	});

	it('the dark block overrides exactly the tokens whose dark value differs', () => {
		const differing = expected.filter(([, light, value]) => light !== value).map(([name]) => name);
		expect(Object.keys(darkBlock).sort()).toEqual(differing.sort());
	});

	it('font families match the design system', () => {
		const quotes = (value: string) => value.replaceAll("'", '"');
		expect(quotes(lightBlock['--font-sans'])).toBe(system.type.families.sans);
		expect(quotes(lightBlock['--font-mono'])).toBe(system.type.families.mono);
	});
});

describe('color tokens (THM-01, THM-06)', () => {
	it('every color value is a HEX color in both themes', () => {
		for (const [name] of expected.filter(([name]) => name.startsWith('--color-'))) {
			expect(lightBlock[name]).toMatch(/^#[0-9a-f]{6}$/);
			expect(dark[name]).toMatch(/^#[0-9a-f]{6}$/);
		}
	});

	for (const [theme, set] of [
		['light', lightBlock],
		['dark', dark]
	] as const) {
		it.each(pairs)(`${theme}: %s on %s reaches %d:1`, (foreground, background, minimum) => {
			expect(contrast(set[foreground], set[background])).toBeGreaterThanOrEqual(minimum);
		});
	}
});
