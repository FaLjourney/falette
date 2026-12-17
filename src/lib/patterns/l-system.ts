import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const ANGLE: NumberParamDef = { type: 'number', min: 12, max: 42, step: 1, default: 24 };
const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 8, step: 1, default: 6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.3, max: 1.6, step: 0.1, default: 0.8 };

const COLORS = 5;
// Aturan tumbuhnya: tiap ujung X memanjang dua ruas, bercabang ke dua sisi.
const RULE = 'F[+X]F[-X]';
// Cabang tak pernah menunjuk ke bawah, jadi akar selalu titik terbawah.
const MAX_LEAN = Math.PI / 2 + 1.15;

interface Segment {
	x1: number;
	y1: number;
	x2: number;
	y2: number;
	bend: number;
	level: number;
}

interface Leaf {
	x: number;
	y: number;
	dir: number;
	len: number;
}

const clampDir = (dir: number) => Math.max(-MAX_LEAN, Math.min(-Math.PI + MAX_LEAN, dir));

/** Tulis ulang aksioma X sebanyak iterasi, lalu tafsirkan sebagai turtle. */
function grow(rng: () => number, iterations: number, angle: number, lean: number, sign: number) {
	let axiom = 'X';
	for (let i = 0; i < iterations; i++) {
		let next = '';
		for (const ch of axiom) next += ch === 'X' ? RULE : ch;
		axiom = next;
	}
	const segments: Segment[] = [];
	const leaves: Leaf[] = [];
	const stack: { x: number; y: number; dir: number; depth: number }[] = [];
	let x = 0;
	let y = 0;
	let dir = -Math.PI / 2 + lean;
	let depth = 0;
	for (const ch of axiom) {
		if (ch === 'F') {
			// Seed: batang berbelok sedikit dan ruas tak sama panjang.
			dir = clampDir(dir + (rng() - 0.5) * 0.035);
			const len = Math.pow(0.82, depth) * (0.9 + rng() * 0.2);
			const x2 = x + Math.cos(dir) * len;
			const y2 = y + Math.sin(dir) * len;
			segments.push({ x1: x, y1: y, x2, y2, bend: (rng() - 0.5) * 0.14 * len, level: depth });
			x = x2;
			y = y2;
		} else if (ch === 'X') {
			// Ujung tumbuh yang tersisa jadi daun, tak semuanya.
			if (rng() < 0.65) leaves.push({ x, y, dir, len: Math.pow(0.82, depth) * 0.5 });
		} else if (ch === '+') {
			dir = clampDir(dir + sign * angle * (0.72 + rng() * 0.56));
		} else if (ch === '-') {
			dir = clampDir(dir - sign * angle * (0.72 + rng() * 0.56));
		} else if (ch === '[') {
			stack.push({ x, y, dir, depth });
			depth++;
		} else if (ch === ']') {
			const saved = stack.pop();
			if (saved) ({ x, y, dir, depth } = saved);
		}
	}
	return { segments, leaves };
}

/** Rumpun pohon/pakis yang tumbuh dari aturan rekursif L-system. */
const lSystem: PatternModule = {
	id: 'l-system',
	name: 'L-System',
	category: 'organic',
	params: { angle: ANGLE, density: DENSITY, thickness: THICKNESS },
	// Batang ditebalkan di thumbnail supaya rumpunnya terbaca kecil.
	thumbParams: { angle: 28, density: 6, thickness: 1.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const angle = (Number(params.angle) * Math.PI) / 180;
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const minDim = Math.min(width, height);
		// Seed: geseran warna, posisi, tinggi, miring, dan cermin tiap pohon.
		const colorOffset = Math.floor(rng() * COLORS);
		const base =
			width > height
				? [
						{ x: 0.1, h: 0.44, maxW: 0.34, drop: 2 },
						{ x: 0.3, h: 0.62, maxW: 0.4, drop: 1 },
						{ x: 0.5, h: 0.86, maxW: 0.56, drop: 0 },
						{ x: 0.7, h: 0.62, maxW: 0.4, drop: 1 },
						{ x: 0.9, h: 0.44, maxW: 0.34, drop: 2 }
					]
				: [
						{ x: 0.18, h: 0.52, maxW: 0.52, drop: 1 },
						{ x: 0.5, h: 0.86, maxW: 0.9, drop: 0 },
						{ x: 0.82, h: 0.52, maxW: 0.52, drop: 1 }
					];
		const specs = base.map((s) => ({
			x: (s.x + (rng() - 0.5) * 0.06) * width,
			h: (s.h + (rng() - 0.5) * 0.07) * height,
			maxW: s.maxW * width,
			drop: s.drop,
			lean: (rng() - 0.5) * 0.09,
			sign: rng() < 0.5 ? 1 : -1
		}));
		let out = el('rect', { width, height, fill: background });
		// Pohon pendek digambar dulu, yang tertinggi paling depan.
		for (const spec of [...specs].sort((a, b) => a.h - b.h)) {
			const iterations = Math.max(3, density - spec.drop);
			const { segments, leaves } = grow(rng, iterations, angle, spec.lean, spec.sign);
			let minX = 0;
			let maxX = 0;
			let minY = 0;
			for (const s of segments) {
				minX = Math.min(minX, s.x1, s.x2);
				maxX = Math.max(maxX, s.x1, s.x2);
				minY = Math.min(minY, s.y1, s.y2);
			}
			// Skala dari kotak tumbuhnya sendiri: muat di potret maupun lanskap,
			// dan sudut lebar membuat tajuk melebar lalu pohon memendek.
			const scale = Math.min(spec.h / -minY, spec.maxW / (maxX - minX));
			let rootX = spec.x;
			if (spec.drop === 0) {
				const margin = width * 0.04;
				if (rootX + minX * scale < margin) rootX = margin - minX * scale;
				if (rootX + maxX * scale > width - margin) rootX = width - margin - maxX * scale;
			}
			const tx = (v: number) => rootX + v * scale;
			const ty = (v: number) => height + v * scale;
			// Ruas digabung per tingkat: satu path per warna dan ketebalan.
			const byLevel = new Map<number, string>();
			for (const s of segments) {
				const dx = s.x2 - s.x1;
				const dy = s.y2 - s.y1;
				const len = Math.hypot(dx, dy) || 1;
				const cx = (s.x1 + s.x2) / 2 - (dy / len) * s.bend;
				const cy = (s.y1 + s.y2) / 2 + (dx / len) * s.bend;
				const d =
					`M${num(tx(s.x1))} ${num(ty(s.y1))}` +
					`Q${num(tx(cx))} ${num(ty(cy))} ${num(tx(s.x2))} ${num(ty(s.y2))}`;
				byLevel.set(s.level, (byLevel.get(s.level) ?? '') + d);
			}
			const baseWidth = minDim * 0.012 * thickness * (spec.h / height / 0.86);
			for (const [level, d] of [...byLevel].sort((a, b) => a[0] - b[0])) {
				const band = Math.min(COLORS - 1, Math.floor((level / iterations) * COLORS));
				out += el('path', {
					d,
					fill: 'none',
					stroke: colors[(colorOffset + band) % COLORS],
					'stroke-width': Math.max(0.6, baseWidth * Math.pow(0.76, level)),
					'stroke-linecap': 'round'
				});
			}
			if (leaves.length) {
				let d = '';
				for (const leaf of leaves) {
					const len = Math.min(leaf.len * scale, minDim * 0.022);
					d +=
						`M${num(tx(leaf.x))} ${num(ty(leaf.y))}` +
						`L${num(tx(leaf.x) + Math.cos(leaf.dir) * len)} ` +
						`${num(ty(leaf.y) + Math.sin(leaf.dir) * len)}`;
				}
				out += el('path', {
					d,
					fill: 'none',
					stroke: colors[(colorOffset + COLORS - 1) % COLORS],
					'stroke-width': Math.max(1.1, baseWidth * 0.34),
					'stroke-linecap': 'round'
				});
			}
		}
		return out;
	}
};

export default lSystem;
