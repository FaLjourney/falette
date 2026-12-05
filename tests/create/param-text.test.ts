import { describe, expect, it } from 'vitest';
import {
	formatParam,
	optionLabel,
	paramFormat,
	paramLabel
} from '../../src/lib/components/create/param-text';
import en from '../../src/lib/i18n/en.json';
import id from '../../src/lib/i18n/id.json';
import { translator } from '../../src/lib/i18n/index';
import { loadPatterns } from '../../src/lib/patterns/index';

const tEn = translator(en);
const tId = translator(id);
const patterns = await loadPatterns();

describe('param labels (PAT-02, NFR Bahasa)', () => {
	it('every param of every pattern module has a label in both dictionaries', () => {
		for (const pattern of patterns) {
			for (const key of Object.keys(pattern.params)) {
				expect(paramLabel(tEn, pattern.id, key).trim(), `${pattern.id}.${key}`).not.toBe('');
				expect(paramLabel(tId, pattern.id, key).trim(), `${pattern.id}.${key}`).not.toBe('');
			}
		}
	});

	it('every option of every choice param has a label in both dictionaries', () => {
		for (const pattern of patterns) {
			for (const [key, def] of Object.entries(pattern.params)) {
				if (def.type !== 'choice') continue;
				for (const option of def.options) {
					expect(optionLabel(tEn, pattern.id, key, option).trim()).not.toBe('');
					expect(optionLabel(tId, pattern.id, key, option).trim()).not.toBe('');
				}
			}
		}
	});

	it('has no labels for params that no module has', () => {
		const labelled = Object.entries(en.patternPanel.params).flatMap(([pattern, labels]) =>
			Object.keys(labels).map((key) => `${pattern}.${key}`)
		);
		const params = patterns.flatMap((pattern) =>
			Object.keys(pattern.params).map((key) => `${pattern.id}.${key}`)
		);
		expect(labelled.sort()).toEqual(params.sort());
	});

	it('uses the texts of the approved table', () => {
		expect(paramLabel(tId, 'arcs', 'layers')).toBe('Lapisan');
		expect(paramLabel(tEn, 'arcs', 'layers')).toBe('Layers');
		expect(paramLabel(tId, 'arcs', 'focus')).toBe('Titik fokus');
		expect(paramLabel(tEn, 'arcs', 'focus')).toBe('Focus point');
		expect(paramLabel(tId, 'gradient', 'type')).toBe('Jenis');
		expect(optionLabel(tEn, 'gradient', 'type', 'radial')).toBe('Radial');
	});
});

describe('paramFormat and formatParam (docs/design-system: Slider, Field)', () => {
	const byId = Object.fromEntries(patterns.map((pattern) => [pattern.id, pattern.params]));

	it('shows a 0–1 range as a percentage, angle in degrees, the rest as a number', () => {
		expect(paramFormat('curve', byId.arcs.curve)).toBe('percent');
		expect(paramFormat('spread', byId.gradient.spread)).toBe('percent');
		expect(paramFormat('angle', byId.gradient.angle)).toBe('degree');
		expect(paramFormat('layers', byId.arcs.layers)).toBe('number');
		expect(paramFormat('frequency', byId.waves.frequency)).toBe('number');
	});

	for (const lang of ['en', 'id'] as const) {
		it(`${lang}: "60%", "5%", "135°", "5", and "2"`, () => {
			expect(formatParam(0.6, 'percent', lang)).toBe('60%');
			expect(formatParam(0.05, 'percent', lang)).toBe('5%');
			expect(formatParam(135, 'degree', lang)).toBe('135°');
			expect(formatParam(5, 'number', lang)).toBe('5');
			expect(formatParam(2, 'number', lang)).toBe('2');
		});
	}

	it('rounds the float noise of a step away: 0.6000000000000001 is still "60%"', () => {
		expect(formatParam(0.6000000000000001, 'percent', 'id')).toBe('60%');
	});
});
