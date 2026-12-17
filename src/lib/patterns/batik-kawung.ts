import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.3, step: 0.05, default: 1 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.01,
	max: 0.09,
	step: 0.005,
	default: 0.04
};

const COLORS = 5;

/** Subpath satu elips lonjong: sumbu panjang searah `angle` (derajat). */
function ellipsePath(cx: number, cy: number, a: number, b: number, angle: number): string {
	const rad = (angle * Math.PI) / 180;
	const ux = Math.cos(rad) * a;
	const uy = Math.sin(rad) * a;
	const x1 = cx - ux;
	const y1 = cy - uy;
	const x2 = cx + ux;
	const y2 = cy + uy;
	return (
		`M${num(x1)} ${num(y1)} A${num(a)} ${num(b)} ${num(angle)} 0 1 ${num(x2)} ${num(y2)} ` +
		`A${num(a)} ${num(b)} ${num(angle)} 0 1 ${num(x1)} ${num(y1)} Z`
	);
}

/** Subpath lingkaran kecil untuk pusat motif. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)} ${num(cy)} A${num(r)} ${num(r)} 0 1 0 ${num(cx + r)} ${num(cy)} ` +
		`A${num(r)} ${num(r)} 0 1 0 ${num(cx - r)} ${num(cy)} Z`
	);
}

/** Subpath belah ketupat pengisi celah antar-motif. */
function diamondPath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx)} ${num(cy - r)} L${num(cx + r)} ${num(cy)} ` +
		`L${num(cx)} ${num(cy + r)} L${num(cx - r)} ${num(cy)} Z`
	);
}

/**
 * Batik kawung Jawa: empat elips lonjong berpotongan di satu pusat per
 * motif, tersusun dalam grid teratur rapat. Garis elips ganda dan belah
 * ketupat di celah antar-motif meniru isen-isen batik tulis.
 */
const batikKawung: PatternModule = {
	id: 'batik-kawung',
	name: 'Batik Kawung',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, thickness: THICKNESS },
	// Motif lebih besar dan garis lebih tebal di thumbnail supaya empat
	// kelopaknya tetap terbaca kecil.
	thumbParams: { density: 4, size: 1.05, thickness: 0.055 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const size = Number(params.size);
		const thickness = Number(params.thickness);
		// Sel dibatasi dari luas kanvas supaya motif tetap wajar pada
		// ukuran ekstrem (mis. sangat tinggi), bukan hanya dari lebar.
		const cell = Math.max(width / density, Math.sqrt((width * height) / 240));
		const cols = Math.ceil(width / cell) + 1;
		const rows = Math.ceil(height / cell) + 1;
		const startX = (width - (cols - 1) * cell) / 2;
		const startY = (height - (rows - 1) * cell) / 2;
		const radius = (cell / 2) * size;
		const stroke = Math.max(0.5, cell * thickness);

		// Seed: rotasi peran warna, kelopak menghadap mata angin atau
		// diagonal, dan fase papan catur antar-motif.
		const offset = Math.floor(rng() * COLORS);
		const baseAngle = rng() < 0.5 ? 0 : 45;
		const phase = rng() < 0.5 ? 0 : 1;
		const petalA = colors[offset % COLORS];
		const petalB = colors[(offset + 1) % COLORS];
		const line = colors[(offset + 2) % COLORS];
		const center = colors[(offset + 3) % COLORS];
		const accent = colors[(offset + 4) % COLORS];

		// Semua motif digabung per lapisan jadi segelintir elemen path,
		// jadi jumlah elemen tetap kecil pada parameter maksimum.
		let gaps = '';
		let fillsA = '';
		let fillsB = '';
		let outlines = '';
		let inners = '';
		let centers = '';

		// Belah ketupat di titik temu empat motif, digambar lebih dulu
		// supaya tertutup ujung kelopak saat ukuran motif besar.
		const gapR = cell * 0.1;
		for (let row = 0; row <= rows; row++) {
			for (let col = 0; col <= cols; col++) {
				gaps += diamondPath(startX + (col - 0.5) * cell, startY + (row - 0.5) * cell, gapR);
			}
		}

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const cx = startX + col * cell;
				const cy = startY + row * cell;
				// Pasangan kelopak berhadapan sewarna; motif tetangga
				// menukar kedua warna seperti papan catur kain.
				const swapped = (col + row + phase) % 2 === 1;
				for (let petal = 0; petal < 4; petal++) {
					const angle = baseAngle + petal * 90;
					const rad = (angle * Math.PI) / 180;
					// Pusat elips digeser keluar dari pusat motif; ujung
					// dalamnya melewati pusat sedikit sehingga keempat
					// elips saling berpotongan, bukan hanya bersentuhan.
					const px = cx + Math.cos(rad) * radius * 0.48;
					const py = cy + Math.sin(rad) * radius * 0.48;
					const a = radius * 0.52;
					const b = radius * 0.34;
					const shape = ellipsePath(px, py, a, b, angle);
					if ((petal % 2 === 0) !== swapped) fillsA += shape;
					else fillsB += shape;
					outlines += shape;
					inners += ellipsePath(px, py, a * 0.68, b * 0.6, angle);
				}
				centers += circlePath(cx, cy, radius * 0.13);
			}
		}

		let out = el('rect', { width, height, fill: background });
		out += el('path', {
			d: gaps,
			fill: accent,
			stroke: line,
			'stroke-width': stroke * 0.5,
			'stroke-linejoin': 'round'
		});
		out += el('path', { d: fillsA, fill: petalA });
		out += el('path', { d: fillsB, fill: petalB });
		// Garis luar digambar sesudah semua isian supaya potongan antar
		// kelopak tetap terlihat seperti garis canting batik.
		out += el('path', { d: outlines, fill: 'none', stroke: line, 'stroke-width': stroke });
		out += el('path', {
			d: inners,
			fill: 'none',
			stroke: accent,
			'stroke-width': stroke * 0.45
		});
		out += el('path', {
			d: centers,
			fill: center,
			stroke: line,
			'stroke-width': stroke * 0.6
		});
		return out;
	}
};

export default batikKawung;
