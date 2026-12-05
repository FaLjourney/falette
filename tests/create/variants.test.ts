import { describe, expect, it } from 'vitest';
import type { CompleteDesign } from '../../src/lib/components/create/complete';
import { renderVariants, svgDataUri } from '../../src/lib/components/create/variants';
import { render } from '../../src/lib/engine/render';
import type { PatternModule } from '../../src/lib/engine/types';
import arcs from '../../src/lib/patterns/arcs';
import gradient from '../../src/lib/patterns/gradient';
import hills from '../../src/lib/patterns/hills';
import waves from '../../src/lib/patterns/waves';
import { normalizeParams, type Device } from '../../src/lib/share/link';
import { designConfig } from '../fixtures/design-config';

const patterns: PatternModule[] = [arcs, hills, waves, gradient];

const devices: Record<string, Device> = {
	preset: { preset: 'ios-63' },
	landscape: { preset: 'mba-13' },
	custom: { width: 1133, height: 2516 }
};

/** A complete design of this pattern at its default params, as Create builds it. */
function design(
	pattern: PatternModule,
	device: Device,
	overrides: Partial<CompleteDesign> = {}
): CompleteDesign {
	return {
		pattern: pattern.id,
		seed: '42',
		palette: ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'],
		background: 'auto',
		mode: 'pair',
		device,
		params: normalizeParams(pattern.params, {}),
		...overrides
	};
}

const HEX = /#[0-9a-fA-F]{6}/g;

/** The SVG with every #rrggbb replaced by one marker, so only the structure is left. */
const withoutColors = (svg: string) => svg.replace(HEX, '#COLOR');

/**
 * Like `withoutColors`, and also with element IDs and the references to them replaced by a marker.
 * Gradient names its `<linearGradient>` after a hash of its own markup, stop colors included, so
 * the two variants carry different IDs for the same composition.
 */
const withoutColorsAndIds = (svg: string) =>
	withoutColors(svg)
		.replace(/ id="[^"]*"/g, ' id="ID"')
		.replace(/url\(#[^)]*\)/g, 'url(#ID)');

describe('renderVariants for every mode (MODE-01, until session 8)', () => {
	for (const pattern of patterns) {
		for (const mode of ['pair', 'light', 'dark'] as const) {
			it(`renders both variants of ${pattern.id} when m=${mode}`, () => {
				const complete = design(pattern, devices.preset, { mode });
				const { light, dark } = renderVariants(complete, pattern);
				expect(light).toBe(render(designConfig(complete, 'light'), pattern));
				expect(dark).toBe(render(designConfig(complete, 'dark'), pattern));
			});
		}
	}
});

describe('renderVariants (MODE-01)', () => {
	for (const pattern of patterns) {
		for (const [name, device] of Object.entries(devices)) {
			it(`renders ${pattern.id} for a ${name} device exactly as render() of the design config`, () => {
				const complete = design(pattern, device);
				const { light, dark } = renderVariants(complete, pattern);
				expect(light).toBe(render(designConfig(complete, 'light'), pattern));
				expect(dark).toBe(render(designConfig(complete, 'dark'), pattern));
			});
		}
	}

	it('renders a manual background and a short palette like render() does', () => {
		const complete = design(arcs, devices.preset, { palette: ['e07a5f'], background: 'f4efe6' });
		const { light, dark } = renderVariants(complete, arcs);
		expect(light).toBe(render(designConfig(complete, 'light'), arcs));
		expect(dark).toBe(render(designConfig(complete, 'dark'), arcs));
	});

	it('renders the params and the seed of the design', () => {
		const complete = design(waves, devices.landscape, {
			seed: 'senja',
			params: { layers: 9, amplitude: 0.8, frequency: 4 }
		});
		const { light, dark } = renderVariants(complete, waves);
		expect(light).toBe(render(designConfig(complete, 'light'), waves));
		expect(dark).toBe(render(designConfig(complete, 'dark'), waves));
	});

	it('returns SVG strings for light and dark', () => {
		const { light, dark } = renderVariants(design(hills, devices.preset), hills);
		for (const svg of [light, dark]) {
			expect(typeof svg).toBe('string');
			expect(svg).toContain('<svg');
			expect(svg.trimEnd().endsWith('</svg>')).toBe(true);
		}
	});

	it('gives the size of the device to both images', () => {
		const { light, dark } = renderVariants(design(arcs, { width: 1133, height: 2516 }), arcs);
		for (const svg of [light, dark]) {
			expect(svg).toContain('viewBox="0 0 1133 2516"');
		}
	});

	for (const pattern of patterns) {
		it(`has the same structure in light and dark for ${pattern.id}, and only the colors differ`, () => {
			const { light, dark } = renderVariants(design(pattern, devices.preset), pattern);
			expect(light).not.toBe(dark);
			expect(withoutColorsAndIds(light)).toBe(withoutColorsAndIds(dark));
			expect(light.match(HEX)).not.toEqual(dark.match(HEX));
		});
	}

	for (const pattern of [arcs, hills, waves]) {
		it(`has the same text in light and dark for ${pattern.id} once every #rrggbb is a marker`, () => {
			const { light, dark } = renderVariants(design(pattern, devices.preset), pattern);
			expect(withoutColors(light)).toBe(withoutColors(dark));
		});
	}

	it('keeps the structure the same across variants for each device', () => {
		for (const pattern of patterns) {
			for (const device of Object.values(devices)) {
				const { light, dark } = renderVariants(design(pattern, device), pattern);
				expect(withoutColorsAndIds(light), `${pattern.id} ${JSON.stringify(device)}`).toBe(
					withoutColorsAndIds(dark)
				);
			}
		}
	});

	it('gives the same pair for the same design', () => {
		const complete = design(gradient, devices.preset);
		expect(renderVariants(complete, gradient)).toEqual(renderVariants(complete, gradient));
	});

	it('gives different wallpapers for different seeds (PAT-04)', () => {
		const first = renderVariants(design(arcs, devices.preset, { seed: '1' }), arcs);
		const second = renderVariants(design(arcs, devices.preset, { seed: '2' }), arcs);
		expect(first.light).not.toBe(second.light);
		expect(first.dark).not.toBe(second.dark);
	});

	it('does not change the design it is given', () => {
		const complete = design(arcs, devices.preset);
		const before = structuredClone(complete);
		renderVariants(complete, arcs);
		expect(complete).toEqual(before);
	});
});

describe('svgDataUri', () => {
	const PREFIX = 'data:image/svg+xml,';

	it('starts with the SVG data URI prefix', () => {
		expect(svgDataUri('<svg/>').startsWith(PREFIX)).toBe(true);
	});

	it('round-trips a rendered SVG through decodeURIComponent', () => {
		for (const pattern of patterns) {
			const { light, dark } = renderVariants(design(pattern, devices.preset), pattern);
			for (const svg of [light, dark]) {
				const uri = svgDataUri(svg);
				expect(uri.startsWith(PREFIX)).toBe(true);
				expect(decodeURIComponent(uri.slice(PREFIX.length))).toBe(svg);
			}
		}
	});

	it('contains no raw <, " or # after the prefix', () => {
		for (const pattern of patterns) {
			const { light } = renderVariants(design(pattern, devices.preset), pattern);
			const body = svgDataUri(light).slice(PREFIX.length);
			expect(body).not.toContain('<');
			expect(body).not.toContain('"');
			expect(body).not.toContain('#');
		}
	});

	it('keeps colors and references intact for an <img>, where # would start a fragment', () => {
		const svg =
			'<svg xmlns="http://www.w3.org/2000/svg"><path fill="#e07a5f"/><use href="#a"/></svg>';
		const uri = svgDataUri(svg);
		expect(uri).not.toContain('#');
		expect(decodeURIComponent(uri.slice(PREFIX.length))).toBe(svg);
	});

	it('round-trips characters that are special in URLs', () => {
		const svg = `<svg a="1 & 2" b='x' c="100%" d="a+b" e="é😀" f="?q=1&r=2#h">\n\t</svg>`;
		const body = svgDataUri(svg).slice(PREFIX.length);
		expect(decodeURIComponent(body)).toBe(svg);
		expect(body).not.toMatch(/[<"#]/);
	});

	it('round-trips an empty string', () => {
		expect(svgDataUri('')).toBe(PREFIX);
		expect(decodeURIComponent(svgDataUri('').slice(PREFIX.length))).toBe('');
	});
});
