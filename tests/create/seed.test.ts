import { afterEach, describe, expect, it, vi } from 'vitest';
import { randomSeed } from '../../src/lib/components/create/seed';

/** The largest double below 1, the highest value `Math.random()` can return. */
const JUST_BELOW_ONE = 1 - Number.EPSILON / 2;

/** A random source that returns the given values in order and records how often it was asked. */
function sequence(...values: number[]) {
	let calls = 0;
	const random = vi.fn(() => {
		const value = values[Math.min(calls, values.length - 1)];
		calls += 1;
		return value;
	});
	return random;
}

/** Evenly spread values in [0, 1), standing in for many draws. */
const sweep = Array.from({ length: 20000 }, (_, i) => i / 20000);

afterEach(() => {
	vi.restoreAllMocks();
});

describe('randomSeed (PAT-04, PAT-05)', () => {
	it('is always text holding a whole number from 1 to 99999', () => {
		for (const value of [...sweep, 0, JUST_BELOW_ONE, 0.5]) {
			const seed = randomSeed(undefined, () => value);
			expect(seed, String(value)).toMatch(/^[1-9]\d{0,4}$/);
			const number = Number(seed);
			expect(Number.isInteger(number)).toBe(true);
			expect(number).toBeGreaterThanOrEqual(1);
			expect(number).toBeLessThanOrEqual(99999);
		}
	});

	it('reaches both ends of the range', () => {
		expect(randomSeed(undefined, () => 0)).toBe('1');
		expect(randomSeed(undefined, () => JUST_BELOW_ONE)).toBe('99999');
		expect(randomSeed(undefined, () => 0.9999999999)).toBe('99999');
	});

	it('covers the whole range, not a part of it', () => {
		const seeds = sweep.map((value) => Number(randomSeed(undefined, () => value)));
		expect(Math.min(...seeds)).toBe(1);
		expect(Math.max(...seeds)).toBeGreaterThan(99990);
		expect(new Set(seeds).size).toBeGreaterThan(15000);
	});

	it('gives larger seeds for larger random values', () => {
		const low = Number(randomSeed(undefined, () => 0.1));
		const middle = Number(randomSeed(undefined, () => 0.5));
		const high = Number(randomSeed(undefined, () => 0.9));
		expect(low).toBeLessThan(middle);
		expect(middle).toBeLessThan(high);
		expect(low).toBeGreaterThan(5000);
		expect(low).toBeLessThan(15000);
		expect(high).toBeGreaterThan(85000);
		expect(high).toBeLessThan(95000);
	});

	it('draws once when there is nothing to avoid', () => {
		const random = sequence(0.3);
		randomSeed(undefined, random);
		expect(random).toHaveBeenCalledTimes(1);
	});

	it('draws once when the draw differs from the previous seed', () => {
		const random = sequence(0, 0.5);
		expect(randomSeed('99999', random)).toBe('1');
		expect(random).toHaveBeenCalledTimes(1);
	});

	it('is never equal to the previous seed at either end of the range', () => {
		const atLow = sequence(0, 0.5);
		const low = randomSeed('1', atLow);
		expect(low).not.toBe('1');
		expect(atLow).toHaveBeenCalledTimes(2);

		const atHigh = sequence(JUST_BELOW_ONE, 0.5);
		const high = randomSeed('99999', atHigh);
		expect(high).not.toBe('99999');
		expect(atHigh).toHaveBeenCalledTimes(2);
	});

	it('is forced to draw again when random() returns the previous seed first', () => {
		const first = randomSeed(undefined, () => 0.37);
		const random = sequence(0.37, 0.37, 0.37, 0.81);
		const seed = randomSeed(first, random);
		expect(seed).not.toBe(first);
		expect(random).toHaveBeenCalledTimes(4);
		expect(seed).toBe(randomSeed(undefined, () => 0.81));
	});

	it('is never equal to the previous seed whatever random() returns', () => {
		for (const value of sweep.filter((_, i) => i % 7 === 0)) {
			const previous = randomSeed(undefined, () => value);
			const seed = randomSeed(previous, sequence(value, value, (value + 0.5) % 1));
			expect(seed, previous).not.toBe(previous);
			expect(seed).toMatch(/^[1-9]\d{0,4}$/);
		}
	});

	it('ignores a previous seed that is not a number from the range', () => {
		const random = sequence(0, 0.5);
		expect(randomSeed('senja-teduh-42', random)).toBe('1');
		expect(random).toHaveBeenCalledTimes(1);
		expect(randomSeed('', sequence(0))).toBe('1');
		expect(randomSeed('0', sequence(0))).toBe('1');
	});

	it('uses Math.random by default', () => {
		const spy = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(JUST_BELOW_ONE);
		expect(randomSeed()).toBe('1');
		expect(randomSeed()).toBe('99999');
		expect(spy).toHaveBeenCalledTimes(2);
	});

	it('uses Math.random by default when avoiding the previous seed', () => {
		const spy = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.5);
		const seed = randomSeed('1');
		expect(seed).not.toBe('1');
		expect(spy).toHaveBeenCalledTimes(2);
	});
});
