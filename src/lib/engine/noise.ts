import { mulberry32 } from './prng';

const LATTICE = 256;

/**
 * Seeded 2D gradient noise: smooth, zero on the integer lattice, about [-1, 1], and the same
 * for the same `seed`. Draw `seed` once from the pattern's rng (`(rng() * 2 ** 32) >>> 0`),
 * so the noise costs one draw and its table never depends on params.
 */
export function createNoise2D(seed: number): (x: number, y: number) => number {
	const stream = mulberry32(seed);
	const cell = Array.from({ length: LATTICE }, (_, i) => i);
	for (let i = LATTICE - 1; i > 0; i--) {
		const j = Math.floor(stream() * (i + 1));
		[cell[i], cell[j]] = [cell[j], cell[i]];
	}
	const gx = new Float64Array(LATTICE);
	const gy = new Float64Array(LATTICE);
	for (let i = 0; i < LATTICE; i++) {
		const angle = 2 * Math.PI * stream();
		gx[i] = Math.cos(angle);
		gy[i] = Math.sin(angle);
	}
	const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
	const corner = (ix: number, iy: number, dx: number, dy: number) => {
		const g = cell[(cell[ix & (LATTICE - 1)] + iy) & (LATTICE - 1)];
		return gx[g] * dx + gy[g] * dy;
	};
	return (x, y) => {
		const x0 = Math.floor(x);
		const y0 = Math.floor(y);
		const fx = x - x0;
		const fy = y - y0;
		const u = fade(fx);
		const v = fade(fy);
		const top = corner(x0, y0, fx, fy) * (1 - u) + corner(x0 + 1, y0, fx - 1, fy) * u;
		const bottom =
			corner(x0, y0 + 1, fx, fy - 1) * (1 - u) + corner(x0 + 1, y0 + 1, fx - 1, fy - 1) * u;
		// Unit gradients peak at sqrt(2) / 2, so this stretches the range to about [-1, 1].
		return Math.SQRT2 * (top * (1 - v) + bottom * v);
	};
}

/**
 * Fractal noise: `octaves` layers of `noise`, each twice as fine and `gain` times as strong,
 * divided by the total strength so the result stays in about [-1, 1].
 */
export function fbm2D(
	noise: (x: number, y: number) => number,
	x: number,
	y: number,
	octaves: number,
	gain = 0.5
): number {
	let sum = 0;
	let strength = 1;
	let total = 0;
	let frequency = 1;
	for (let i = 0; i < octaves; i++) {
		// The offset keeps the zero points of the lattice of different octaves apart.
		sum += strength * noise(x * frequency + i * 17.31, y * frequency + i * 9.77);
		total += strength;
		strength *= gain;
		frequency *= 2;
	}
	return sum / total;
}
