import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

// density = jumlah anak tangga pasangan basa; pilinan mengikuti (~9 per putaran).
const DENSITY: NumberParamDef = { type: 'number', min: 8, max: 36, step: 1, default: 18 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.4, max: 2, step: 0.1, default: 1 };
// Kemiringan sumbu heliks dari vertikal: 0 tegak, 90 mendatar.
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 90, step: 1, default: 28 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface StrandPoint {
	x: number;
	y: number;
	front: boolean;
}

/** Double helix: two twisted ribbons woven over/under, joined by coloured base-pair rungs. */
const dnaHelix: PatternModule = {
	id: 'dna-helix',
	name: 'DNA Helix',
	category: 'math',
	params: { density: DENSITY, thickness: THICKNESS, angle: ANGLE },
	// Anak tangga lebih sedikit dan pita lebih tebal supaya pilinannya terbaca kecil.
	thumbParams: { density: 12, thickness: 1.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rungs = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const theta = (Number(params.angle) * Math.PI) / 180;
		const unit = Math.min(width, height);
		// Seed: lean direction, starting phase, centre drift, and colour rotation.
		const lean = rng() < 0.5 ? 1 : -1;
		const phase0 = rng() * Math.PI * 2;
		const drift = lerp(-0.04, 0.04, rng()) * unit;
		const colorOffset = Math.floor(rng() * COLORS);
		const pairOffset = Math.floor(rng() * 3);
		// Sumbu heliks dan arah tegak lurusnya; panjang dilebihkan supaya
		// ujung pita keluar kanvas, bukan berhenti di tengah.
		const dx = lean * Math.sin(theta);
		const dy = Math.cos(theta);
		const nx = -dy;
		const ny = dx;
		const cx = width / 2 + nx * drift;
		const cy = height / 2 + ny * drift;
		const half =
			Math.min(
				width / 2 / Math.max(Math.abs(dx), 1e-6),
				height / 2 / Math.max(Math.abs(dy), 1e-6)
			) +
			unit * 0.18;
		const length = half * 2;
		const amplitude = unit * 0.3;
		const turns = rungs / 9;
		const strandWidth = unit * 0.035 * thickness;
		const rungWidth = Math.max(1, unit * 0.012 * thickness);
		const nodeRadius = strandWidth * 0.72;

		// Titik pada satu pita: simpangan tegak lurus cos, kedalaman sin.
		// Pita kedua selalu berlawanan fase setengah putaran.
		const pointAt = (t: number, sign: 1 | -1): StrandPoint => {
			const s = (t - 0.5) * length;
			const phase = phase0 + t * turns * Math.PI * 2;
			const off = sign * amplitude * Math.cos(phase);
			return {
				x: cx + dx * s + nx * off,
				y: cy + dy * s + ny * off,
				front: sign * Math.sin(phase) >= 0
			};
		};

		let out = el('rect', { width, height, fill: background });

		// Pita dipecah jadi ruas depan/belakang agar pilinannya saling
		// menimpa: ruas belakang digambar dulu, lalu anak tangga, lalu
		// ruas depan menutup persilangannya.
		const steps = Math.max(160, rungs * 16);
		const backRuns: { d: string; color: string }[] = [];
		const frontRuns: { d: string; color: string }[] = [];
		for (const sign of [1, -1] as const) {
			const color = colors[(colorOffset + (sign === 1 ? 0 : 1)) % COLORS];
			let run: StrandPoint[] = [pointAt(0, sign)];
			for (let i = 1; i <= steps; i++) {
				const point = pointAt(i / steps, sign);
				if (point.front !== run[0].front) {
					// Titik batas ikut di kedua ruas supaya pitanya tak putus.
					run.push(point);
					const d = run.map((p, j) => `${j === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`).join('');
					(run[0].front ? frontRuns : backRuns).push({ d, color });
					run = [point];
				} else {
					run.push(point);
				}
			}
			const d = run.map((p, j) => `${j === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`).join('');
			(run[0].front ? frontRuns : backRuns).push({ d, color });
		}
		const drawRuns = (runs: { d: string; color: string }[], front: boolean) => {
			for (const run of runs) {
				const w = strandWidth * (front ? 1.12 : 0.82);
				out += el('path', {
					d: run.d,
					fill: 'none',
					stroke: run.color,
					'stroke-width': w,
					'stroke-linecap': 'round',
					'stroke-opacity': front ? 1 : 0.5
				});
				// Kilau tipis di tengah pita supaya terasa seperti pita, bukan garis.
				out += el('path', {
					d: run.d,
					fill: 'none',
					stroke: background,
					'stroke-width': w * 0.36,
					'stroke-linecap': 'round',
					'stroke-opacity': front ? 0.3 : 0.18
				});
			}
		};
		drawRuns(backRuns, false);

		// Anak tangga: dua paruh warna pasangan basa bertemu di titik tengah.
		// Jenis pasangan berputar teratur agar ketiga warna tangga selalu
		// muncul; sisi kiri-kanannya diacak seed.
		const pairTypes: [number, number][] = [
			[2, 3],
			[3, 4],
			[4, 2]
		];
		const nodes: { point: StrandPoint; color: string }[] = [];
		for (let i = 0; i < rungs; i++) {
			const t = (i + 0.5) / rungs;
			const a = pointAt(t, 1);
			const b = pointAt(t, -1);
			const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
			let [left, right] = pairTypes[(i + pairOffset) % pairTypes.length];
			if (rng() < 0.5) [left, right] = [right, left];
			const halves: [StrandPoint, { x: number; y: number }, number][] = [
				[a, mid, left],
				[b, mid, right]
			];
			for (const [from, to, colorIndex] of halves) {
				out += el('line', {
					x1: from.x,
					y1: from.y,
					x2: to.x,
					y2: to.y,
					stroke: colors[(colorOffset + colorIndex) % COLORS],
					'stroke-width': rungWidth,
					'stroke-linecap': 'round'
				});
			}
			out += el('circle', { cx: mid.x, cy: mid.y, r: rungWidth * 0.9, fill: background });
			nodes.push(
				{ point: a, color: colors[colorOffset % COLORS] },
				{ point: b, color: colors[(colorOffset + 1) % COLORS] }
			);
		}

		drawRuns(frontRuns, true);

		// Simpul di tiap ujung anak tangga menutup sambungan pita dan tangga.
		for (const node of nodes) {
			out += el('circle', {
				cx: node.point.x,
				cy: node.point.y,
				r: nodeRadius * (node.point.front ? 1 : 0.8),
				fill: node.color,
				stroke: background,
				'stroke-width': Math.max(1, unit * 0.004),
				'fill-opacity': node.point.front ? 1 : 0.65
			});
		}
		return out;
	}
};

export default dnaHelix;
