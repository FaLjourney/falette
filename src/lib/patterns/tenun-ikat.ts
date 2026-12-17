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
		const layerPaths = layers.map(() => '');
		let bandA = '';
		let bandB = '';
		let stripes = '';
		let sideMotifs = '';
		let sideCenters = '';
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
				motifs.push({ cx, cy: my, rx, ry });
				layers.forEach((layer, i) => {
					layerPaths[i] += steppedDiamond(
						cx,
						my,
						rx * layer.scale,
						ry * layer.scale,
						layer.scale > 0.4 ? 5 : 3
					);
				});
				// Motif kecil di celah antar-motif utama.
				const sx = cx + cellW / 2;
				sideMotifs += steppedDiamond(sx, my, cellW * 0.13, cellH * 0.11, 3);
				sideCenters += steppedDiamond(sx, my, cellW * 0.055, cellH * 0.045, 2);
			}
		}

		// Geometri lapisan didefinisikan sekali lalu dipakai ulang untuk
		// salinan hantu dan lapisan utama, supaya SVG tidak membengkak.
		// ID berasal dari geometrinya sendiri, jadi SVG sehalaman tidak
		// saling meminjam definisi.
		const idBase = `ti${hashSeed(layerPaths.join('')).toString(36)}`;
		const layerId = (i: number) => `${idBase}-${i}`;
		let out = el('rect', { width, height, fill: background });
		out += el('defs', {}, layerPaths.map((d, i) => el('path', { id: layerId(i), d })).join(''));
		out += el('path', { d: bandA, fill: color(1), 'fill-opacity': 0.07 });
		out += el('path', { d: bandB, fill: color(4), 'fill-opacity': 0.1 });
		out += el('path', { d: stripes, fill: color(3), 'fill-opacity': 0.55 });
		out += el('path', { d: sideMotifs, fill: color(4) });
		out += el('path', { d: sideCenters, fill: background });

		// Bulu ikat bagian pertama: salinan lapisan warna digeser vertikal
		// makin jauh makin pudar, searah benang lungsi. Softness 0 = tajam.
		if (softness > 0.01) {
			const bleed = softness * cellH * 0.035;
			const fade = 0.35 + 0.65 * softness;
			layers.forEach((layer, i) => {
				if (!layer.ghost) return;
				for (const [step, opacity] of [
					[1, 0.28],
					[-1, 0.28],
					[2, 0.14],
					[-2, 0.14]
				] as const) {
					out += el('use', {
						href: `#${layerId(i)}`,
						fill: layer.fill,
						'fill-opacity': opacity * fade,
						transform: `translate(0 ${num(step * bleed)})`
					});
				}
			});
		}

		layers.forEach((layer, i) => {
			out += el('use', { href: `#${layerId(i)}`, fill: layer.fill });
		});

		// Bulu ikat bagian kedua: serat vertikal pendek di sepanjang tepi
		// motif terluar, panjang dan goyangannya dari seed, terkendali
		// softness. Semua serat digabung jadi satu elemen path.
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
							`M${num(px)} ${num(py - dirY * len * 0.25)} ` +
							`L${num(px)} ${num(py + dirY * len * 0.75)} `;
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
