import { hashSeed } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.55, max: 1.25, step: 0.05, default: 0.92 };

const COLORS = 5;

/** Subpath belah ketupat berundak: sisi miringnya tangga, bukan garis lurus. */
function steppedDiamond(cx: number, cy: number, rx: number, ry: number, steps: number): string {
	const dx = num(rx / steps);
	const dy = num(ry / steps);
	// Atas -> kanan -> bawah -> kiri -> atas; arah langkah pertama tiap
	// kuadran bergantian supaya undakannya simetris terhadap kedua sumbu.
	// Langkah relatif h/v menjaga path tetap ringkas.
	let d = `M${num(cx)} ${num(cy - ry)}`;
	for (let i = 0; i < steps; i++) d += `h${dx}v${dy}`;
	for (let i = 0; i < steps; i++) d += `v${dy}h-${dx}`;
	for (let i = 0; i < steps; i++) d += `h-${dx}v-${dy}`;
	for (let i = 0; i < steps; i++) d += `v-${dy}h${dx}`;
	return `${d}Z`;
}

/** Subpath persegi panjang untuk pita register dan garis pembatas. */
function rectPath(x: number, y: number, w: number, h: number): string {
	return `M${num(x)} ${num(y)} H${num(x + w)} V${num(y + h)} H${num(x)} Z`;
}

interface Motif {
	cx: number;
	cy: number;
	rx: number;
	ry: number;
	scale: number;
}

/**
 * Tenun ikat: motif belah ketupat bertingkat bersarang dalam register
 * horizontal, dengan motif kecil di celahnya. Tepi warna berbulu halus
 * searah benang lungsi (vertikal) lewat salinan hantu bergeser dan serat
 * pendek di perimeter motif, bukan blur menyeluruh.
 */
const tenunIkat: PatternModule = {
	id: 'tenun-ikat',
	name: 'Tenun Ikat',
	category: 'tiles-textiles',
	params: { density: DENSITY, softness: SOFTNESS, spread: SPREAD },
	// Motif lebih besar di thumbnail supaya undakan dan bulunya terbaca.
	thumbParams: { density: 4, softness: 0.55, spread: 1.05 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const softness = Math.min(1, Math.max(0, Number(params.softness)));
		const spread = Number(params.spread);
		// Sel dibatasi dari luas kanvas supaya jumlah motif tetap wajar
		// pada rasio ekstrem, bukan hanya dari lebar.
		const cellW = Math.max(width / density, Math.sqrt((width * height) / 120));
		const cellH = cellW * 1.18;
		const cols = Math.ceil(width / cellW) + 1;
		const rows = Math.ceil(height / cellH) + 1;
		const startX = (width - (cols - 1) * cellW) / 2;
		const startY = (height - (rows - 1) * cellH) / 2;

		// Seed: rotasi peran warna dan baris mana yang bergeser setengah sel.
		const offset = Math.floor(rng() * COLORS);
		const phase = rng() < 0.5 ? 0 : 1;
		const color = (i: number) => colors[(offset + i) % COLORS];

		// Lapisan motif dari luar ke dalam; lapisan latar memisahkan cincin
		// warna. Hanya lapisan warna yang diberi salinan hantu berbulu.
		const layers: { scale: number; fill: string; ghost: boolean }[] = [
			{ scale: 1, fill: color(0), ghost: true },
			{ scale: 0.82, fill: background, ghost: false },
			{ scale: 0.66, fill: color(1), ghost: true },
			{ scale: 0.48, fill: background, ghost: false },
			{ scale: 0.34, fill: color(2), ghost: true },
			{ scale: 0.16, fill: color(3), ghost: false },
			{ scale: 0.06, fill: background, ghost: false }
		];
		let bandA = '';
		let bandB = '';
		let stripes = '';
		const motifs: Motif[] = [];

		for (let row = 0; row < rows; row++) {
			const cy = startY + row * cellH;
			// Pita register bergantian sangat tipis, plus garis pembatas
			// ganda di batas antar-register seperti tepi bidang kain.
			const band = rectPath(0, cy - cellH / 2, width, cellH);
			if ((row + phase) % 2 === 0) bandA += band;
			else bandB += band;
			const edgeY = cy - cellH / 2;
			const stripeH = Math.max(1, cellH * 0.018);
			stripes += rectPath(0, edgeY - cellH * 0.035 - stripeH / 2, width, stripeH);
			stripes += rectPath(0, edgeY + cellH * 0.035 - stripeH / 2, width, stripeH);

			const rowShift = (row + phase) % 2 === 1 ? cellW / 2 : 0;
			for (let col = 0; col < cols; col++) {
				// Seed: goyangan kecil tiap motif, seperti tenunan tangan.
				const cx = startX + col * cellW + rowShift + (rng() - 0.5) * cellW * 0.03;
				const my = cy + (rng() - 0.5) * cellH * 0.025;
				const scale = 0.97 + rng() * 0.06;
				const rx = cellW * 0.46 * spread * scale;
				const ry = cellH * 0.42 * scale;
				motifs.push({ cx, cy: my, rx, ry, scale });
			}
		}

		// Motif didefinisikan sekali di defs pada titik asal — geometri tiap
		// lapisan, motif utuh tujuh lapisan, motif hantu (lapisan warna saja),
		// motif kecil di celah antar-motif, dan seluruh posisi hantu — lalu
		// tiap motif cukup satu <use> bertransformasi, bukan geometri penuh
		// per motif. ID di-hash dari isi defs-nya sendiri (geometri, warna,
		// posisi), jadi SVG sehalaman seperti thumbnail terang/gelap tidak
		// saling meminjam definisi yang berbeda.
		const rx0 = cellW * 0.46 * spread;
		const ry0 = cellH * 0.42;
		const layerDs = layers.map((layer) =>
			steppedDiamond(0, 0, rx0 * layer.scale, ry0 * layer.scale, layer.scale > 0.4 ? 5 : 3)
		);
		const sideDs = [
			steppedDiamond(0, 0, cellW * 0.13, cellH * 0.11, 3),
			steppedDiamond(0, 0, cellW * 0.055, cellH * 0.045, 2)
		];
		// Posisi dibulatkan ke piksel utuh dan skala ke 3 desimal: selisihnya
		// di bawah setengah piksel, tapi transform-nya jauh lebih pendek.
		const motifTransform = motifs.map(
			(m) =>
				`translate(${Math.round(m.cx)} ${Math.round(m.cy)}) scale(${Number(m.scale.toFixed(3))})`
		);
		const sideTransform = motifs.map(
			(m) => `translate(${Math.round(m.cx + cellW / 2)} ${Math.round(m.cy)})`
		);
		const idBase = `ti${hashSeed(
			[
				...layerDs,
				...layers.map((layer) => layer.fill),
				...sideDs,
				color(4),
				background,
				...motifTransform,
				...sideTransform
			].join('')
		).toString(36)}`;
		const layerUse = (i: number) => el('use', { href: `#${idBase}${i}`, fill: layers[i].fill });
		const ghost = softness > 0.01;
		let defs = layerDs.map((d, i) => el('path', { id: `${idBase}${i}`, d })).join('');
		defs += el('g', { id: `${idBase}m` }, layers.map((_, i) => layerUse(i)).join(''));
		if (ghost) {
			defs += el(
				'g',
				{ id: `${idBase}g` },
				layers.flatMap((layer, i) => (layer.ghost ? [layerUse(i)] : [])).join('')
			);
			defs += el(
				'g',
				{ id: `${idBase}a` },
				motifTransform.map((transform) => el('use', { href: `#${idBase}g`, transform })).join('')
			);
		}
		defs += el(
			'g',
			{ id: `${idBase}s` },
			el('path', { d: sideDs[0], fill: color(4) }) + el('path', { d: sideDs[1], fill: background })
		);

		let out = el('rect', { width, height, fill: background });
		out += el('defs', {}, defs);
		out += el('path', { d: bandA, fill: color(1), 'fill-opacity': 0.07 });
		out += el('path', { d: bandB, fill: color(4), 'fill-opacity': 0.1 });
		out += el('path', { d: stripes, fill: color(3), 'fill-opacity': 0.55 });
		out += sideTransform.map((transform) => el('use', { href: `#${idBase}s`, transform })).join('');

		// Bulu ikat bagian pertama: salinan seluruh motif hantu digeser
		// vertikal makin jauh makin pudar, searah benang lungsi.
		// Softness 0 = tajam.
		if (ghost) {
			const bleed = softness * cellH * 0.035;
			const fade = 0.35 + 0.65 * softness;
			for (const [step, opacity] of [
				[1, 0.28],
				[-1, 0.28],
				[2, 0.14],
				[-2, 0.14]
			] as const) {
				out += el('use', {
					href: `#${idBase}a`,
					'fill-opacity': opacity * fade,
					transform: `translate(0 ${num(step * bleed)})`
				});
			}
		}

		out += motifTransform
			.map((transform) => el('use', { href: `#${idBase}m`, transform }))
			.join('');

		// Bulu ikat bagian kedua: serat vertikal pendek di sepanjang tepi
		// motif terluar, panjang dan goyangannya dari seed, terkendali
		// softness. Semua serat digabung jadi satu elemen path; koordinat
		// dibulatkan ke piksel utuh dan garisnya cukup perintah V.
		if (softness > 0.01) {
			let fringe = '';
			const samples = 5;
			for (const { cx, cy, rx, ry } of motifs) {
				// Empat sisi miring: titik awal, titik akhir, arah bulu vertikal.
				const edges: [number, number, number, number, number][] = [
					[cx, cy - ry, cx + rx, cy, -1],
					[cx + rx, cy, cx, cy + ry, 1],
					[cx, cy + ry, cx - rx, cy, 1],
					[cx - rx, cy, cx, cy - ry, -1]
				];
				edges.forEach(([x1, y1, x2, y2, dirY]) => {
					for (let i = 0; i < samples; i++) {
						const t = (i + 0.5) / samples;
						const px = x1 + (x2 - x1) * t + (rng() - 0.5) * cellW * 0.02 * softness;
						const py = y1 + (y2 - y1) * t;
						const len = cellH * (0.03 + 0.16 * softness) * (0.55 + rng() * 0.9);
						fringe +=
							`M${Math.round(px)} ${Math.round(py - dirY * len * 0.25)}` +
							`V${Math.round(py + dirY * len * 0.75)}`;
					}
				});
			}
			out += el('path', {
				d: fringe,
				fill: 'none',
				stroke: color(0),
				'stroke-width': Math.max(0.8, cellW * 0.014),
				'stroke-opacity': 0.18 + 0.5 * softness,
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default tenunIkat;
