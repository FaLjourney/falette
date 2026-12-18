import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.1, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.75 };

const COLORS = 5;
const PANELS = 8;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Umbrella {
	cx: number;
	cy: number;
	w: number;
	depth: number;
	tilt: number;
	colorOffset: number;
}

/** Open ribbed umbrellas seen from a tilted top view, thin rain behind them. */
const umbrellas: PatternModule = {
	id: 'umbrellas',
	name: 'Umbrellas',
	category: 'landscape',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Lebih sedikit dan lebih besar di thumbnail supaya panel dan rusuk terbaca.
	thumbParams: { density: 5, size: 1.15, spread: 0.9 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		// Payung terdekat selebar ~0,42 sisi terpendek; yang jauh menyusut
		// sampai sepertiganya dan lebih pudar.
		const nearW = unit * 0.42 * size;
		// Spread 0 menarik semua payung berkerumun ke tengah kanvas,
		// spread 1 menyebarkannya sampai ke tepi.
		const pull = 0.45 + 0.55 * spread;
		// Offset warna berlangkah dua dari satu titik awal acak: panel utama
		// dan selang-selingnya menjamin kelima warna tampil walau density
		// paling kecil.
		const colorBase = Math.floor(rng() * COLORS);

		// Kedalaman berstrata supaya selalu ada payung jauh dan dekat,
		// lalu posisi dicoba beberapa kali agar tidak saling menumpuk.
		// Strata kedalaman diacak supaya ukuran tidak bergradasi
		// sistematis mengikuti strata posisi.
		const depthStrata = Array.from({ length: density }, (_, i) => i);
		for (let i = density - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[depthStrata[i], depthStrata[j]] = [depthStrata[j], depthStrata[i]];
		}
		const placed: Umbrella[] = [];
		for (let i = 0; i < density; i++) {
			const depth = (depthStrata[i] + rng()) / density;
			const w = nearW * lerp(0.34, 1, depth ** 1.1) * lerp(0.85, 1.15, rng());
			const rx = w / 2;
			const ry = w * 0.36;
			let best: Umbrella | null = null;
			let bestScore = -Infinity;
			for (let attempt = 0; attempt < 16; attempt++) {
				// Strata sepanjang sumbu panjang kanvas menjamin payung
				// tersebar merata, bukan mengumpul di tengah.
				const along = (i + 0.12 + 0.76 * rng()) / density;
				const rawCx =
					height >= width
						? lerp(rx * 0.8, width - rx * 0.8, rng())
						: lerp(rx * 0.8, width - rx * 0.8, along);
				const rawCy =
					height >= width
						? lerp(ry + w * 0.04, height - ry - w * 0.24, along)
						: lerp(ry + w * 0.04, height - ry - w * 0.24, rng());
				const cx = width / 2 + (rawCx - width / 2) * pull;
				const cy = height / 2 + (rawCy - height / 2) * pull;
				let score = Infinity;
				for (const other of placed) {
					const dx = (cx - other.cx) / ((w + other.w) / 2);
					const dy = (cy - other.cy) / (((w + other.w) / 2) * 0.8);
					score = Math.min(score, Math.hypot(dx, dy));
				}
				if (score > bestScore) {
					bestScore = score;
					best = {
						cx,
						cy,
						w,
						depth,
						tilt: lerp(-0.14, 0.14, rng()),
						colorOffset: (colorBase + i * 2) % COLORS
					};
				}
				if (score > 0.92) break;
			}
			if (best) placed.push(best);
		}
		// Gambar dari yang terjauh supaya payung dekat menimpa yang jauh.
		placed.sort((a, b) => a.depth - b.depth);

		// Hujan tipis di latar: garis miring pendek beropacity rendah,
		// cukup terasa sebagai hujan tanpa menenggelamkan payung.
		let rain = '';
		const rainCount = Math.min(220, Math.round(44 * ((width * height) / (unit * unit))));
		const rainColor = colors[(colorBase + 4) % COLORS];
		for (let i = 0; i < rainCount; i++) {
			const x = rng() * width;
			const y = rng() * height;
			const len = unit * lerp(0.03, 0.055, rng());
			rain += el('line', {
				x1: x,
				y1: y,
				x2: x - len * 0.34,
				y2: y + len,
				stroke: rainColor,
				'stroke-width': Math.max(1, unit * 0.0022),
				'stroke-opacity': 0.14,
				'stroke-linecap': 'round'
			});
		}

		let out = el('rect', { width, height, fill: background }) + rain;
		for (const umbrella of placed) {
			const { cx, cy, w, depth } = umbrella;
			const rx = w / 2;
			// Elips kanopi yang lebih pendek dari lebarnya = dilihat dari
			// atas miring; hub digeser sedikit ke atas mengikuti kemiringan.
			const ry = w * 0.36;
			const opacity = lerp(0.55, 1, depth ** 0.8);
			const color = (shift: number) => colors[(umbrella.colorOffset + shift) % COLORS];
			const cos = Math.cos(umbrella.tilt);
			const sin = Math.sin(umbrella.tilt);
			const pt = (x: number, y: number): [number, number] => [
				cx + x * cos - y * sin,
				cy + x * sin + y * cos
			];
			const hub = pt(0, -ry * 0.2);
			// Ujung rusuk di tepi elips, mulai dari atas searah jarum jam.
			const rim: Array<[number, number]> = [];
			for (let k = 0; k < PANELS; k++) {
				const angle = -Math.PI / 2 + (k * Math.PI * 2) / PANELS;
				rim.push(pt(Math.cos(angle) * rx, Math.sin(angle) * ry));
			}

			// Gagang dulu (di belakang kanopi): poros turun melewati tepi
			// bawah lalu melengkung jadi kait J yang mengintip keluar.
			const shaftTop = pt(0, ry * 0.3);
			const shaftBottom = pt(0, ry + w * 0.13);
			const hookEnd = pt(w * 0.09, ry + w * 0.13);
			const hookCtrl = pt(w * 0.09, ry + w * 0.21);
			out += el('path', {
				d:
					`M ${num(shaftTop[0])} ${num(shaftTop[1])} ` +
					`L ${num(shaftBottom[0])} ${num(shaftBottom[1])} ` +
					`Q ${num(hookCtrl[0])} ${num(hookCtrl[1])} ${num(hookEnd[0])} ${num(hookEnd[1])}`,
				fill: 'none',
				stroke: color(3),
				'stroke-width': Math.max(1.5, w * 0.028),
				'stroke-opacity': opacity,
				'stroke-linecap': 'round'
			});

			// Delapan panel baji dari hub ke tepi, dua warna berselang-seling.
			// Tepi antar ujung rusuk ditarik masuk (scallop) khas payung.
			for (let k = 0; k < PANELS; k++) {
				const a = rim[k];
				const b = rim[(k + 1) % PANELS];
				const midAngle = -Math.PI / 2 + ((k + 0.5) * Math.PI * 2) / PANELS;
				const ctrl = pt(Math.cos(midAngle) * rx * 0.9, Math.sin(midAngle) * ry * 0.9);
				out += el('path', {
					d:
						`M ${num(hub[0])} ${num(hub[1])} L ${num(a[0])} ${num(a[1])} ` +
						`Q ${num(ctrl[0])} ${num(ctrl[1])} ${num(b[0])} ${num(b[1])} Z`,
					fill: color(k % 2),
					'fill-opacity': opacity
				});
			}

			// Rusuk tipis warna latar dari hub ke tiap ujung tepi.
			let ribs = '';
			for (const [x, y] of rim) {
				ribs += `M ${num(hub[0])} ${num(hub[1])} L ${num(x)} ${num(y)} `;
			}
			out += el('path', {
				d: ribs.trim(),
				fill: 'none',
				stroke: background,
				'stroke-width': Math.max(1, w * 0.013),
				'stroke-opacity': 0.5 * opacity,
				'stroke-linecap': 'round'
			});

			// Ujung ferrule kecil di hub.
			out += el('circle', {
				cx: hub[0],
				cy: hub[1],
				r: Math.max(1.5, w * 0.032),
				fill: color(3),
				'fill-opacity': opacity
			});
		}
		return out;
	}
};

export default umbrellas;
