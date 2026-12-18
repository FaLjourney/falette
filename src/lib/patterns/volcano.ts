import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const HEIGHT: NumberParamDef = { type: 'number', min: 0.3, max: 0.75, step: 0.05, default: 0.52 };
const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 6 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Titik [x, y] menjadi path tertutup. */
const polygon = (pts: [number, number][]) =>
	pts.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join(' ') + ' Z';

/**
 * Gunung berapi strata yang sangat minimalis: satu kerucut terpotong berkawah
 * dengan pita-pita lapisan mendatar, kepulan asap lembut yang hanyut ke satu
 * sisi, dan satu aliran lava tipis meruncing turun dari kawah. Selebihnya
 * ruang kosong.
 */
const volcano: PatternModule = {
	id: 'volcano',
	name: 'Volcano',
	category: 'landscape',
	params: { height: HEIGHT, layers: LAYERS, softness: SOFTNESS },
	// Kerucut lebih tinggi dan lapisan lebih sedikit supaya terbaca kecil.
	thumbParams: { height: 0.62, layers: 5, softness: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const softness = Number(params.softness);
		const unit = Math.min(width, height);

		// Seed: semua undian tetap di muka, urutannya tak tergantung parameter,
		// jadi mengubah satu parameter tak mengacak ciri gunungnya.
		const colorOffset = Math.floor(rng() * COLORS);
		const centerX = width * (0.5 + (rng() - 0.5) * 0.08);
		const asymLeft = lerp(0.88, 1.08, rng());
		const asymRight = lerp(0.88, 1.08, rng());
		const craterShare = lerp(0.1, 0.16, rng());
		const drift = (rng() < 0.5 ? -1 : 1) * lerp(0.12, 0.37, rng());
		const smokePhase = rng() * Math.PI * 2;
		const puffJitter = Array.from({ length: 7 }, () => lerp(0.85, 1.15, rng()));
		const lavaSide = rng() < 0.5 ? -1 : 1;
		const lavaEnd = lerp(0.55, 0.8, rng());
		const lavaPhase = rng() * Math.PI * 2;
		const bandWeights = Array.from({ length: LAYERS.max }, () => lerp(0.75, 1.3, rng()));
		const boundaryAmp = Array.from({ length: LAYERS.max + 1 }, () => lerp(-1, 1, rng()));
		const boundaryPhase = Array.from({ length: LAYERS.max + 1 }, () => rng() * Math.PI * 2);

		// Kerucut duduk di tepi bawah. Lebar alas dibatasi lebar kanvas supaya
		// di potret lerengnya keluar di dekat sudut bawah, di lanskap gunungnya
		// berdiri di tengah dengan ruang kosong di kedua sisi.
		const coneH = height * Number(params.height);
		const topY = height - coneH;
		const baseHalf = Math.min(width * 0.54, coneH * 1.05);
		const craterHalf = baseHalf * craterShare;
		const craterDip = Math.max(unit * 0.012, craterHalf * 0.22);
		// Softness melengkungkan lereng: 0 nyaris lurus, 1 curam di puncak dan
		// melandai melebar di kaki, seperti kerucut strata sungguhan.
		const exponent = lerp(1.05, 1.45, softness);
		const halfAt = (t: number, side: -1 | 1) =>
			craterHalf + (baseHalf * (side < 0 ? asymLeft : asymRight) - craterHalf) * t ** exponent;
		const yAt = (t: number) => topY + coneH * t;

		// Batas antarlapisan bergelombang sangat tipis, nol di kedua lereng.
		// Pita di atas dan di bawah batas yang sama memakai fungsi yang sama,
		// jadi tak ada celah di antara keduanya.
		const wave = (boundary: number, u: number) =>
			coneH *
			0.01 *
			(0.2 + 0.8 * softness) *
			boundaryAmp[boundary] *
			Math.sin(Math.PI * u) *
			Math.sin(2 * Math.PI * u + boundaryPhase[boundary]);

		let out = el('rect', { width, height, fill: background });

		// Asap: gumpalan membesar dan memudar sambil hanyut, halo tembus
		// pandang di belakangnya yang melebar mengikuti softness. Digambar
		// sebelum kerucut supaya gumpalan terbawah tersembunyi di balik bibir
		// kawah. Tinggi kepulan menyesuaikan ruang di atas puncak, lalu
		// seluruh kepulan (tinggi, hanyutan, dan radius gumpalan) diskalakan
		// turun seperlunya supaya gumpalan teratas beserta halonya tetap
		// utuh di dalam kanvas di semua ukuran dan parameter; tanpa ini
		// puncak tinggi memotong asap di tepi atas.
		const desiredPlumeH = Math.min(height * 0.3, topY * 0.92);
		const smokeFill = colors[(colorOffset + 3) % COLORS];
		const puffs = puffJitter.length;
		const haloGrow = 1 + softness * 0.32 * 2;
		const smokeMargin = Math.max(1, unit * 0.01);
		let smokeScale = 1;
		for (let i = 0; i < puffs; i++) {
			const p = i / (puffs - 1);
			const offsetX =
				drift * desiredPlumeH * p ** 1.3 + Math.sin(smokePhase + p * 4) * unit * 0.012 * p;
			const rise = desiredPlumeH * (0.06 + 0.88 * p ** 0.9);
			const rx = unit * lerp(0.035, 0.11, p) * puffJitter[i] * haloGrow;
			const ry = rx * 0.62;
			smokeScale = Math.min(smokeScale, (topY - smokeMargin) / (rise + ry));
			if (offsetX + rx > 0)
				smokeScale = Math.min(smokeScale, (width - smokeMargin - centerX) / (offsetX + rx));
			if (rx - offsetX > 0)
				smokeScale = Math.min(smokeScale, (centerX - smokeMargin) / (rx - offsetX));
		}
		smokeScale = Math.max(0, smokeScale);
		const plumeH = desiredPlumeH * smokeScale;
		for (let i = 0; i < puffs; i++) {
			const p = i / (puffs - 1);
			const cx =
				centerX +
				drift * plumeH * p ** 1.3 +
				Math.sin(smokePhase + p * 4) * unit * 0.012 * p * smokeScale;
			const cy = topY - plumeH * (0.06 + 0.88 * p ** 0.9);
			const rx = unit * lerp(0.035, 0.11, p) * puffJitter[i] * smokeScale;
			const ry = rx * 0.62;
			const baseOpacity = lerp(0.5, 0.1, p) * lerp(1, 0.8, softness);
			for (let layer = 2; layer >= 0; layer--) {
				const grow = 1 + softness * 0.32 * layer;
				const opacity = layer === 0 ? baseOpacity : (baseOpacity * softness * 0.4) / layer;
				if (opacity <= 0.003) continue;
				out += el('ellipse', {
					cx,
					cy,
					rx: rx * grow,
					ry: ry * grow,
					fill: smokeFill,
					opacity
				});
			}
		}

		// Pita strata dari puncak ke kaki. Warna berputar bolak-balik di tiga
		// slot pertama supaya pita bersebelahan tak pernah sama; asap dan lava
		// mengambil dua slot sisanya.
		const totalWeight = bandWeights.slice(0, layers).reduce((sum, w) => sum + w, 0);
		const edges = [0];
		for (let i = 0; i < layers; i++) edges.push(edges[i] + bandWeights[i] / totalWeight);
		const strataCycle = [0, 1, 2, 1];
		const samples = 8;
		for (let i = 0; i < layers; i++) {
			const tTop = edges[i];
			const tBot = edges[i + 1];
			const pts: [number, number][] = [];
			// Tepi atas kiri ke kanan; pita teratas melengkung turun di tengah
			// membentuk mangkuk kawah.
			for (let s = 0; s <= samples; s++) {
				const u = s / samples;
				const x = lerp(centerX - halfAt(tTop, -1), centerX + halfAt(tTop, 1), u);
				const y =
					i === 0 ? topY + craterDip * Math.sin(Math.PI * u) ** 1.5 : yAt(tTop) + wave(i, u);
				pts.push([x, y]);
			}
			// Lereng kanan turun, tepi bawah kanan ke kiri, lereng kiri naik.
			for (let s = 1; s < 4; s++) {
				const t = lerp(tTop, tBot, s / 4);
				pts.push([centerX + halfAt(t, 1), yAt(t)]);
			}
			for (let s = samples; s >= 0; s--) {
				const u = s / samples;
				const x = lerp(centerX - halfAt(tBot, -1), centerX + halfAt(tBot, 1), u);
				const y = i === layers - 1 ? height : yAt(tBot) + wave(i + 1, u);
				pts.push([x, y]);
			}
			for (let s = 3; s >= 1; s--) {
				const t = lerp(tTop, tBot, s / 4);
				pts.push([centerX - halfAt(t, -1), yAt(t)]);
			}
			out += el('path', {
				d: polygon(pts),
				fill: colors[(colorOffset + strataCycle[i % strataCycle.length]) % COLORS],
				'fill-opacity': lerp(0.88, 1, (tTop + tBot) / 2)
			});
		}

		// Bayangan sangat tipis di separuh kanan kerucut supaya bentuknya
		// terbaca tanpa mengotori pita strata.
		const shade: [number, number][] = [[centerX, topY + craterDip]];
		for (let s = 0; s <= samples; s++) {
			const u = s / samples;
			shade.push([
				lerp(centerX, centerX + craterHalf, u),
				topY + craterDip * Math.cos((Math.PI * u) / 2) ** 1.5
			]);
		}
		for (let s = 1; s <= 12; s++) {
			const t = s / 12;
			shade.push([centerX + halfAt(t, 1), yAt(t)]);
		}
		shade.push([centerX, height]);
		out += el('path', { d: polygon(shade), fill: '#000000', opacity: 0.06 });

		// Lava: kolam kecil di kawah, lalu satu aliran yang meluncur melewati
		// bibir dan meruncing turun di muka lereng. Jangkauannya diukur dari
		// lebar kerucut di ketinggian itu sendiri supaya aliran tak pernah
		// keluar siluet, dan lebarnya cukup terbaca di ukuran kecil: ujungnya
		// selebar pangkal aliran versi lama. Pendar tembus pandang di
		// bawahnya melebar mengikuti softness.
		const lavaFill = colors[(colorOffset + 4) % COLORS];
		out += el('ellipse', {
			cx: centerX,
			cy: topY + craterDip * 0.62,
			rx: craterHalf * 0.62,
			ry: Math.max(unit * 0.008, craterHalf * 0.2),
			fill: lavaFill,
			opacity: 0.95
		});
		const flow: [number, number][] = [];
		const steps = 16;
		for (let s = 0; s <= steps; s++) {
			const p = s / steps;
			const t = lavaEnd * p;
			const reach = halfAt(t, lavaSide) * lerp(0.2, 0.68, p ** 1.2);
			const wobble = Math.sin(lavaPhase + p * 5) * unit * 0.008 * p;
			flow.push([centerX + lavaSide * reach + wobble, yAt(t) + craterDip * (1 - p) * 0.62]);
		}
		const ribbon = (widthScale: number) => {
			const left: [number, number][] = [];
			const right: [number, number][] = [];
			for (let s = 0; s <= steps; s++) {
				const p = s / steps;
				const half = (unit * 0.013 * widthScale * (1 - p * 0.55)) / 2;
				left.push([flow[s][0] - half, flow[s][1]]);
				right.push([flow[s][0] + half, flow[s][1]]);
			}
			return polygon([...left, ...right.reverse()]);
		};
		out += el('path', {
			d: ribbon(lerp(1.5, 2.4, softness)),
			fill: lavaFill,
			opacity: lerp(0.1, 0.2, softness)
		});
		out += el('path', { d: ribbon(1), fill: lavaFill, opacity: 0.95 });

		return out;
	}
};

export default volcano;
