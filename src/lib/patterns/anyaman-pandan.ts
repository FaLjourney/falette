import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.6, max: 1, step: 0.05, default: 0.9 };
const ANGLE: NumberParamDef = { type: 'number', min: -45, max: 45, step: 1, default: 0 };

const COLORS = 5;
// Batas sel: rasio ekstrem yang diputar memperbesar bilah, bukan menambah
// jumlahnya tanpa henti. Segmen digabung per lapisan jadi elemen tetap sedikit.
const MAX_CELLS = 1100;

/** Persegi sebagai subpath, supaya ribuan segmen cukup jadi satu path per lapisan. */
function rectPath(x: number, y: number, width: number, height: number): string {
	return `M${num(x)} ${num(y)}h${num(width)}v${num(height)}h${num(-width)}Z`;
}

function shuffled(items: readonly number[], rng: () => number): number[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/**
 * Tikar anyaman pandan: bilah lebar datar berselang atas-bawah 1/1 yang
 * konsisten. Bilah yang naik menimpa bilah tegak lurusnya, membuang bayangan
 * di sisi kanan/bawahnya, dan melipat gelap di kedua ujung tempat ia masuk
 * ke bawah; bilah yang tenggelam diredam bayangan anyaman. Serat halus
 * searah bilah dan tepi terang di sisi cahaya membuat bilahnya terasa datar
 * dan lebar, bukan benang.
 */
const anyamanPandan: PatternModule = {
	id: 'anyaman-pandan',
	name: 'Anyaman Pandan',
	category: 'tiles-textiles',
	params: { density: DENSITY, thickness: THICKNESS, angle: ANGLE },
	// Bilah sangat lebar di thumbnail supaya selang atas-bawahnya terbaca.
	thumbParams: { density: 4, thickness: 0.92 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const angle = Number(params.angle);
		const rad = (angle * Math.PI) / 180;
		const cos = Math.abs(Math.cos(rad));
		const sin = Math.abs(Math.sin(rad));
		// Grid menutup kotak pembatas kanvas yang diputar, jadi sudut mana pun
		// tetap penuh tikar tanpa celah latar di pojok.
		const extentX = width * cos + height * sin;
		const extentY = width * sin + height * cos;
		let cell = Math.min(width, height) / density;
		let cols = Math.ceil(extentX / cell) + 1;
		let rows = Math.ceil(extentY / cell) + 1;
		if (cols * rows > MAX_CELLS) {
			cell *= Math.sqrt((cols * rows) / MAX_CELLS);
			cols = Math.ceil(extentX / cell) + 1;
			rows = Math.ceil(extentY / cell) + 1;
		}
		const strip = cell * thickness;

		// Seed: geseran grid, diagonal mana yang naik, urutan warna bilah
		// tegak dan mendatar, lebar tiap bilah yang tak seragam seperti
		// anyaman tangan, kuat bayangan, dan geseran garis serat.
		const phaseX = rng() * cell;
		const phaseY = rng() * cell;
		const flip = rng() < 0.5 ? 0 : 1;
		const warpOrder = shuffled([0, 1, 2, 3, 4], rng);
		const weftOrder = shuffled([0, 1, 2, 3, 4], rng);
		const warpWidth = Array.from({ length: cols }, () => strip * (0.93 + rng() * 0.07));
		const weftWidth = Array.from({ length: rows }, () => strip * (0.93 + rng() * 0.07));
		const shadowOpacity = 0.16 + rng() * 0.08;
		const fiberShift = (rng() - 0.5) * 0.1;

		const x0 = width / 2 - extentX / 2 - phaseX;
		const y0 = height / 2 - extentY / 2 - phaseY;
		const shadowW = cell * 0.09;
		const creaseH = cell * 0.08;
		const lightW = Math.max(1, cell * 0.035);
		const fiberW = Math.max(1, cell * 0.02);

		const under: string[] = Array.from({ length: COLORS }, () => '');
		const over: string[] = Array.from({ length: COLORS }, () => '');
		let underShade = '';
		let sideShadow = '';
		let crease = '';
		let fiberDark = '';
		let light = '';

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const cx = x0 + (col + 0.5) * cell;
				const cy = y0 + (row + 0.5) * cell;
				const vw = warpWidth[col];
				const hw = weftWidth[row];
				// Segmen bilah memanjang sampai tepi bilah tegak lurus di
				// sel sebelah, tempat ia masuk ke bawah: panjangnya
				// cell + celah, jadi bilah terbaca menerus antar sel.
				const vHalf = cell - hw / 2;
				const hHalf = cell - vw / 2;
				const vertical = rectPath(cx - vw / 2, cy - vHalf, vw, vHalf * 2);
				const horizontal = rectPath(cx - hHalf, cy - hw / 2, hHalf * 2, hw);
				const warpOver = (col + row + flip) % 2 === 0;
				if (warpOver) {
					over[warpOrder[col % COLORS]] += vertical;
					under[weftOrder[row % COLORS]] += horizontal;
					underShade += horizontal;
					// Bayangan bilah tegak yang naik, jatuh ke kanan.
					sideShadow += rectPath(cx + vw / 2, cy - cell / 2, shadowW, cell);
					// Lipatan gelap di ujung atas dan bawah, tempat bilah
					// masuk ke bawah bilah mendatar sebelah.
					crease += rectPath(cx - vw / 2, cy - vHalf, vw, creaseH);
					crease += rectPath(cx - vw / 2, cy + vHalf - creaseH, vw, creaseH);
					// Tepi kiri menangkap cahaya; serat searah bilah.
					light += rectPath(cx - vw / 2, cy - vHalf, lightW, vHalf * 2);
					for (const offset of [-0.24, 0.24]) {
						light += rectPath(
							cx + (offset + fiberShift) * vw - fiberW / 2,
							cy - vHalf,
							fiberW,
							vHalf * 2
						);
					}
					fiberDark += rectPath(cx + fiberShift * vw - fiberW / 2, cy - vHalf, fiberW, vHalf * 2);
				} else {
					over[weftOrder[row % COLORS]] += horizontal;
					under[warpOrder[col % COLORS]] += vertical;
					underShade += vertical;
					// Bayangan bilah mendatar yang naik, jatuh ke bawah.
					sideShadow += rectPath(cx - cell / 2, cy + hw / 2, cell, shadowW);
					crease += rectPath(cx - hHalf, cy - hw / 2, creaseH, hw);
					crease += rectPath(cx + hHalf - creaseH, cy - hw / 2, creaseH, hw);
					light += rectPath(cx - hHalf, cy - hw / 2, hHalf * 2, lightW);
					for (const offset of [-0.24, 0.24]) {
						light += rectPath(
							cx - hHalf,
							cy + (offset + fiberShift) * hw - fiberW / 2,
							hHalf * 2,
							fiberW
						);
					}
					fiberDark += rectPath(cx - hHalf, cy + fiberShift * hw - fiberW / 2, hHalf * 2, fiberW);
				}
			}
		}

		let woven = '';
		for (let color = 0; color < COLORS; color++) {
			if (under[color]) woven += el('path', { d: under[color], fill: colors[color] });
		}
		// Bilah tenggelam diredam, lalu bayangan sisi bilah yang naik,
		// baru bilah naiknya sendiri menimpa keduanya.
		woven += el('path', { d: underShade, fill: '#000000', 'fill-opacity': 0.14 });
		woven += el('path', { d: sideShadow, fill: '#000000', 'fill-opacity': shadowOpacity });
		for (let color = 0; color < COLORS; color++) {
			if (over[color]) woven += el('path', { d: over[color], fill: colors[color] });
		}
		woven += el('path', { d: crease, fill: '#000000', 'fill-opacity': 0.24 });
		woven += el('path', { d: fiberDark, fill: '#000000', 'fill-opacity': 0.08 });
		woven += el('path', { d: light, fill: '#ffffff', 'fill-opacity': 0.14 });

		let out = el('rect', { width, height, fill: background });
		out += el(
			'g',
			{ transform: `rotate(${num(angle)} ${num(width / 2)} ${num(height / 2)})` },
			woven
		);
		return out;
	}
};

export default anyamanPandan;
