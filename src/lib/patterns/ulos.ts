import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 3 };
const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 28, step: 1, default: 14 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.45,
	max: 0.85,
	step: 0.05,
	default: 0.65
};

const COLORS = 5;

/**
 * Satu motif geometris kecil di tengah pita motif: belah ketupat bersarang,
 * chevron berpasangan, kait berundak ala gorga, atau salib bertitik.
 * `s` adalah setengah ukuran motif; `flip` membalik kait tiap baris ganjil.
 */
function motif(
	kind: number,
	cx: number,
	cy: number,
	s: number,
	flip: number,
	ground: string,
	ink: string,
	accent: string
): string {
	if (kind === 0) {
		const diamond = (r: number, fill: string) =>
			el('polygon', {
				points:
					`${num(cx)},${num(cy - r)} ${num(cx + r * 0.72)},${num(cy)} ` +
					`${num(cx)},${num(cy + r)} ${num(cx - r * 0.72)},${num(cy)}`,
				fill
			});
		return diamond(s, ink) + diamond(s * 0.55, ground) + diamond(s * 0.28, accent);
	}
	if (kind === 1) {
		const chevron = (dir: number) =>
			el('path', {
				d:
					`M ${num(cx - s * 0.75)} ${num(cy + dir * s * 0.12)} ` +
					`L ${num(cx)} ${num(cy - dir * s * 0.62)} ` +
					`L ${num(cx + s * 0.75)} ${num(cy + dir * s * 0.12)}`,
				fill: 'none',
				stroke: ink,
				'stroke-width': s * 0.28,
				'stroke-linejoin': 'miter',
				'stroke-linecap': 'square'
			});
		return (
			chevron(1) + chevron(-1) + el('circle', { cx, cy: cy + s * 0.62, r: s * 0.14, fill: accent })
		);
	}
	if (kind === 2) {
		const x = (v: number) => num(cx + flip * v * s);
		const y = (v: number) => num(cy + v * s);
		return (
			el('path', {
				d:
					`M ${x(-0.7)} ${y(0.7)} L ${x(-0.7)} ${y(-0.7)} L ${x(0.7)} ${y(-0.7)} ` +
					`L ${x(0.7)} ${y(0.25)} L ${x(-0.15)} ${y(0.25)} L ${x(-0.15)} ${y(-0.25)} ` +
					`L ${x(0.3)} ${y(-0.25)}`,
				fill: 'none',
				stroke: ink,
				'stroke-width': s * 0.24,
				'stroke-linejoin': 'miter',
				'stroke-linecap': 'square'
			}) + el('circle', { cx: cx + flip * s * 0.28, cy: cy + s * 0.55, r: s * 0.13, fill: accent })
		);
	}
	const a = s * 0.28;
	const e = s * 0.75;
	const plus =
		`${num(cx - a)},${num(cy - e)} ${num(cx + a)},${num(cy - e)} ${num(cx + a)},${num(cy - a)} ` +
		`${num(cx + e)},${num(cy - a)} ${num(cx + e)},${num(cy + a)} ${num(cx + a)},${num(cy + a)} ` +
		`${num(cx + a)},${num(cy + e)} ${num(cx - a)},${num(cy + e)} ${num(cx - a)},${num(cy + a)} ` +
		`${num(cx - e)},${num(cy + a)} ${num(cx - e)},${num(cy - a)} ${num(cx - a)},${num(cy - a)}`;
	let out = el('polygon', { points: plus, fill: ink });
	for (const dx of [-0.62, 0.62]) {
		for (const dy of [-0.62, 0.62]) {
			out += el('circle', { cx: cx + dx * s, cy: cy + dy * s, r: s * 0.13, fill: accent });
		}
	}
	return out + el('circle', { cx, cy, r: s * 0.16, fill: ground });
}

/**
 * Kain ulos Batak: lajur vertikal lebar yang dominan dan tegas, bergantian
 * dengan pita sempit berisi motif geometris kecil yang berulang ke bawah.
 */
const ulos: PatternModule = {
	id: 'ulos',
	name: 'Ulos',
	category: 'tiles-textiles',
	params: { layers: LAYERS, density: DENSITY, thickness: THICKNESS },
	// Kelompok lajur dan motif lebih sedikit di thumbnail supaya pitanya terbaca.
	thumbParams: { layers: 3, density: 8, thickness: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const density = Number(params.density);
		const period = width / layers;
		const wideW = period * Number(params.thickness);
		const ribbonW = period - wideW;
		// Seed: rotasi palet, motif pita pertama, fase ulangan motif, dan
		// jumlah garis tepi di dalam lajur lebar.
		const rot = Math.floor(rng() * COLORS);
		const main = colors[rot];
		const ground = colors[(rot + 1) % COLORS];
		const ink = colors[(rot + 2) % COLORS];
		const accent = colors[(rot + 3) % COLORS];
		const pin = colors[(rot + 4) % COLORS];
		const kindOffset = Math.floor(rng() * 4);
		const phase = rng();
		const edgeLines = 1 + Math.floor(rng() * 2);
		let out = el('rect', { width, height, fill: background });
		// Lajur lebar digeser setengah lebarnya, jadi kedua tepi kanvas
		// memotong lajur yang sama dan susunannya simetris.
		const lineW = Math.max(1.5, wideW * 0.02);
		const inset = Math.max(3, wideW * 0.045);
		for (let i = 0; i <= layers; i++) {
			const wideX = -wideW / 2 + i * period;
			out += el('rect', { x: wideX, y: 0, width: wideW, height, fill: main });
			for (let j = 0; j < edgeLines; j++) {
				const off = inset * (j + 1);
				out += el('rect', {
					x: wideX + off,
					y: 0,
					width: lineW,
					height,
					fill: accent,
					opacity: 0.8
				});
				out += el('rect', {
					x: wideX + wideW - off - lineW,
					y: 0,
					width: lineW,
					height,
					fill: accent,
					opacity: 0.8
				});
			}
		}
		// Pita motif di antara lajur lebar: dasar kontras, garis pinstrip
		// mengapit kedua sisinya, lalu motif kecil berulang ke bawah.
		const pitch = height / density;
		const s = Math.min(ribbonW * 0.4, pitch * 0.42);
		const pinW = Math.max(1.5, ribbonW * 0.05);
		for (let i = 0; i < layers; i++) {
			const ribbonX = -wideW / 2 + i * period + wideW;
			const cx = ribbonX + ribbonW / 2;
			out += el('rect', { x: ribbonX, y: 0, width: ribbonW, height, fill: ground });
			out += el('rect', {
				x: ribbonX + ribbonW * 0.07,
				y: 0,
				width: pinW,
				height,
				fill: pin
			});
			out += el('rect', {
				x: ribbonX + ribbonW * 0.93 - pinW,
				y: 0,
				width: pinW,
				height,
				fill: pin
			});
			const kind = (kindOffset + i) % 4;
			for (let row = 0; row <= density; row++) {
				const cy = (row + phase) * pitch;
				const flip = row % 2 === 0 ? 1 : -1;
				// Warna motif bergantian tiap baris supaya pitanya berirama.
				out +=
					row % 2 === 0
						? motif(kind, cx, cy, s, flip, ground, ink, accent)
						: motif(kind, cx, cy, s, flip, ground, accent, ink);
				// Titik pemisah hanya bila jarak antar motif cukup longgar.
				if (pitch > s * 2.6 && row < density) {
					out += el('circle', { cx, cy: cy + pitch / 2, r: s * 0.12, fill: pin });
				}
			}
		}
		return out;
	}
};

export default ulos;
