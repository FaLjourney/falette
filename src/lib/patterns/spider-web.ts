import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 5, max: 16, step: 1, default: 10 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.4, max: 2.4, step: 0.1, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.6, max: 1.4, step: 0.05, default: 1 };

const COLORS = 5;

/**
 * Satu jaring laba-laba: benang radial dari satu pusat, benang penangkap
 * yang melingkar sebagai satu spiral kontinu dan melorot ke dalam di antara
 * dua radial, bingkai luar tak beraturan dengan benang jangkar ke tepi
 * bidang, serta tetes embun yang menempel di simpul-simpulnya.
 * Ketidaksempurnaan kecil dari seed: jarak radial tak rata, simpul bergeser,
 * beberapa ruas putus, dan satu sobekan pendek di lingkaran luar.
 */
const spiderWeb: PatternModule = {
	id: 'spider-web',
	name: 'Spider Web',
	category: 'lines-flow',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Putaran lebih sedikit dan benang lebih tebal supaya jaring terbaca kecil.
	thumbParams: { density: 7, thickness: 1.6, spread: 1.05 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		// Density mengendalikan putaran spiral sekaligus jumlah radial,
		// jadi jaring menebal merata ke dua arah, bukan hanya satu.
		const turns = density;
		const spokes = 9 + density;

		// Seed: posisi pusat, putaran awal, geseran warna, sobekan, radial lemah.
		const cx = width * (0.44 + rng() * 0.12);
		const cy = height * (0.42 + rng() * 0.16);
		const rotation = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		const tearTurn = Math.max(2, Math.floor(turns * (0.55 + rng() * 0.4)));
		const tearStart = Math.floor(rng() * spokes);
		const tearLength = 2 + Math.floor(rng() * 3);
		const weakSpoke = Math.floor(rng() * spokes);

		// Spread mengendalikan jangkauan jaring. Elipsnya hanya mengikuti
		// sebagian rasio aspek bidang, jadi di ponsel jaring memanjang
		// mengikuti layar tanpa menjadi oval yang gepeng.
		const aspect = width / height;
		const base = Math.sqrt(width * height) * 0.54 * spread;
		const rx = base * Math.pow(aspect, 0.32);
		const ry = base / Math.pow(aspect, 0.32);
		const minDim = Math.min(width, height);
		const stroke = Math.max(0.7, minDim * 0.0028 * thickness);
		const spacing = Math.min(rx, ry) / turns;

		const point = (angle: number, frac: number): [number, number] => [
			cx + Math.cos(angle) * rx * frac,
			cy + Math.sin(angle) * ry * frac
		];
		const at = (angle: number, frac: number) => {
			const [x, y] = point(angle, frac);
			return `${num(x)} ${num(y)}`;
		};

		// Sudut radial berjitter tapi tetap berurutan; ujung tiap radial
		// berhenti di jarak yang berbeda-beda di luar putaran terakhir.
		const angles: number[] = [];
		const tipFrac: number[] = [];
		for (let i = 0; i < spokes; i++) {
			angles.push(rotation + ((i + (rng() - 0.5) * 0.36) / spokes) * Math.PI * 2);
			tipFrac.push(1.04 + rng() * 0.13);
		}

		// Simpul spiral: satu titik di tiap perpotongan radial dan putaran.
		// Jaraknya tumbuh sedikit lebih cepat di luar, jadi pusatnya rapat
		// dan lingkaran luarnya lega seperti jaring sungguhan. Jitter kecil
		// per simpul membuat lingkarannya tidak pernah sempurna.
		const steps = turns * spokes;
		const nodeJitter: number[] = [];
		for (let s = 0; s <= steps; s++) nodeJitter.push(0.985 + rng() * 0.03);
		const spiralFrac = (s: number) => (0.07 + 0.93 * Math.pow(s / steps, 1.07)) * nodeJitter[s];
		const spiralAngle = (s: number) => angles[s % spokes] + Math.floor(s / spokes) * Math.PI * 2;

		let out = el('rect', { width, height, fill: background });

		// Benang jangkar: sebagian radial diteruskan jauh keluar bingkai
		// sampai melewati tepi bidang, seolah jaring terikat di luar layar.
		for (let i = 0; i < spokes; i += 4) {
			const reach = (Math.hypot(width, height) / Math.min(rx, ry)) * 0.75;
			const sagAngle = angles[i] + (rng() - 0.5) * 0.05;
			const d =
				`M${at(angles[i], tipFrac[i] * 0.98)} ` +
				`Q${at(sagAngle, (tipFrac[i] + reach) / 2)} ${at(angles[i], reach)}`;
			out += el('path', {
				d,
				fill: 'none',
				stroke: colors[colorOffset % COLORS],
				'stroke-width': stroke * 0.8,
				'stroke-opacity': 0.45,
				'stroke-linecap': 'round'
			});
		}

		// Benang radial dari pusat ke ujungnya, melengkung sangat tipis.
		// Satu radial dibuat lebih pudar, seperti benang yang mulai kendur.
		for (let i = 0; i < spokes; i++) {
			const bend = angles[i] + (rng() - 0.5) * 0.035;
			const d =
				`M${num(cx)} ${num(cy)} ` + `Q${at(bend, tipFrac[i] * 0.55)} ${at(angles[i], tipFrac[i])}`;
			out += el('path', {
				d,
				fill: 'none',
				stroke: colors[colorOffset % COLORS],
				'stroke-width': stroke * 1.2,
				'stroke-opacity': i === weakSpoke ? 0.35 : 0.8,
				'stroke-linecap': 'round'
			});
		}

		// Bingkai luar menghubungkan ujung-ujung radial dengan ruas yang
		// melorot ke dalam, mengikuti ujung yang tak sama jauhnya.
		let frame = '';
		for (let i = 0; i < spokes; i++) {
			const next = (i + 1) % spokes;
			const a0 = angles[i];
			const a1 = angles[next] + (next === 0 ? Math.PI * 2 : 0);
			const midFrac = ((tipFrac[i] + tipFrac[next]) / 2) * (0.94 + rng() * 0.03);
			frame +=
				`${i === 0 ? `M${at(a0, tipFrac[i])}` : ''} ` +
				`Q${at((a0 + a1) / 2, midFrac)} ${at(a1, tipFrac[next])}`;
		}
		out += el('path', {
			d: `${frame} Z`,
			fill: 'none',
			stroke: colors[(colorOffset + 1) % COLORS],
			'stroke-width': stroke * 1.1,
			'stroke-opacity': 0.85,
			'stroke-linejoin': 'round'
		});

		// Spiral penangkap: satu benang kontinu dari dekat pusat ke luar,
		// digambar per putaran supaya tiap putaran bisa berwarna sendiri
		// (kelima warna terpakai bahkan pada density minimum). Tiap ruas
		// melorot ke arah pusat di antara dua radial; sesekali ruas putus,
		// dan sobekan dari seed menghilangkan beberapa ruas berurutan.
		const missing: boolean[] = new Array(steps).fill(false);
		for (let turn = 0; turn < turns; turn++) {
			let d = '';
			let penDown = false;
			for (let i = 0; i < spokes; i++) {
				const s = turn * spokes + i;
				const torn = turn === tearTurn && (i - tearStart + spokes) % spokes < tearLength;
				if (torn || (turn > 1 && rng() < 0.022)) {
					missing[s] = true;
					penDown = false;
					continue;
				}
				const a0 = spiralAngle(s);
				const a1 = spiralAngle(s + 1);
				const f0 = spiralFrac(s);
				const f1 = spiralFrac(s + 1);
				const sag = 0.055 + rng() * 0.055;
				if (!penDown) {
					d += `M${at(a0, f0)} `;
					penDown = true;
				}
				d += `Q${at((a0 + a1) / 2, ((f0 + f1) / 2) * (1 - sag))} ${at(a1, f1)} `;
			}
			if (d !== '') {
				out += el('path', {
					d: d.trim(),
					fill: 'none',
					stroke: colors[(colorOffset + 1 + turn) % COLORS],
					'stroke-width': stroke,
					'stroke-opacity': 0.92,
					'stroke-linecap': 'round'
				});
			}
		}

		// Simpul pusat tempat semua radial bertemu.
		out += el('circle', {
			cx,
			cy,
			r: Math.max(1.2, spacing * 0.16),
			fill: colors[(colorOffset + 2) % COLORS],
			'stroke-opacity': 0.9
		});
		out += el('circle', {
			cx,
			cy,
			r: Math.max(2.4, spacing * 0.34),
			fill: 'none',
			stroke: colors[(colorOffset + 3) % COLORS],
			'stroke-width': stroke * 0.9,
			'stroke-opacity': 0.8
		});

		// Tetes embun menempel di sebagian simpul spiral, makin sering dan
		// makin besar ke arah luar. Isi tetes memakai warna yang berjarak
		// dari warna putarannya, dengan kilau kecil sewarna latar.
		for (let s = spokes; s < steps; s++) {
			const t = s / steps;
			if (missing[s] || rng() > 0.09 + 0.16 * t) continue;
			const [x, y] = point(spiralAngle(s), spiralFrac(s));
			const turn = Math.floor(s / spokes);
			const r = Math.min(minDim * 0.015, Math.max(1, spacing * (0.09 + Math.pow(rng(), 2) * 0.16)));
			out += el('circle', {
				cx: x,
				cy: y,
				r,
				fill: colors[(colorOffset + 3 + turn) % COLORS],
				'fill-opacity': 0.88
			});
			out += el('circle', {
				cx: x - r * 0.34,
				cy: y - r * 0.34,
				r: Math.max(0.4, r * 0.3),
				fill: background,
				'fill-opacity': 0.9
			});
		}

		return out;
	}
};

export default spiderWeb;
