import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.65, max: 1.35, step: 0.05, default: 1 };

const COLORS = 5;
// Sembilan berkas sinar jelujur per simpul, tiap berkas sepasang sinar rapat
// dengan celah antarberkas; panjangnya dimodulasi tiga lobus supaya
// berkasnya menyerupai kelopak kambang, bukan matahari generik.
const BUNDLES = 9;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Koordinat path dibulatkan ke piksel utuh: selisihnya di bawah setengah
// piksel, tapi data path jauh lebih pendek.
const px = (n: number) => String(Math.round(n));

/** Subpath lingkaran penuh dari dua busur, untuk cincin dan simpul tengah. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${px(cx - r)} ${px(cy)} A${num(r)} ${num(r)} 0 1 0 ${px(cx + r)} ${px(cy)} ` +
		`A${num(r)} ${num(r)} 0 1 0 ${px(cx - r)} ${px(cy)} Z`
	);
}

/** Genangan celup tak beraturan di sekitar simpul: delapan titik bergojangan
 *  seed yang dihaluskan lewat titik tengahnya, seperti resapan zat warna. */
function poolPath(cx: number, cy: number, r: number, rng: () => number): string {
	const points = Array.from({ length: 8 }, (_, k) => {
		const angle = (k / 8) * TAU;
		const radius = r * (0.82 + rng() * 0.36);
		return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius] as const;
	});
	const mid = (a: readonly [number, number], b: readonly [number, number]) =>
		`${px((a[0] + b[0]) / 2)} ${px((a[1] + b[1]) / 2)}`;
	let d = `M${mid(points[7], points[0])}`;
	for (let k = 0; k < 8; k++)
		d += ` Q${px(points[k][0])} ${px(points[k][1])} ${mid(points[k], points[(k + 1) % 8])}`;
	return `${d} Z`;
}

/**
 * Sasirangan: kain celup ikat Banjar. Bidang warna berombak adalah hasil
 * celupan; garis putus-putus warna latar adalah bekas jelujur benang yang
 * menahan warna — berkas sinar melengkung dari tiap simpul, cincin putus di
 * sekelilingnya, dan baris jelujur berombak yang merangkai simpul-simpulnya.
 */
const sasirangan: PatternModule = {
	id: 'sasirangan',
	name: 'Sasirangan',
	category: 'tiles-textiles',
	params: { density: DENSITY, curve: CURVE, spread: SPREAD },
	// Simpul besar dan sinar melengkung kuat di thumbnail supaya jelujurnya
	// tetap terbaca sebagai berkas, bukan bintik.
	thumbParams: { density: 3, curve: 0.7, spread: 1.15 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = clamp(Math.round(Number(params.density)), DENSITY.min, DENSITY.max);
		const curve = clamp(Number(params.curve), CURVE.min, CURVE.max);
		const spread = clamp(Number(params.spread), SPREAD.min, SPREAD.max);
		// Sel dibatasi dari luas kanvas supaya jumlah simpul tetap wajar pada
		// rasio ekstrem, bukan hanya dari lebar.
		const cell = Math.max(width / density, Math.sqrt((width * height) / 110));
		const pitchY = cell * 0.92;

		// Seed: geseran peran warna, fase grid simpul, dan fase ombak celupan.
		const colorOffset = Math.floor(rng() * COLORS);
		const phaseX = rng() * cell;
		const phaseY = rng() * pitchY;
		const bandPhase = rng() * TAU;
		const wavePhase = rng() * TAU;
		const color = (i: number) => colors[(((colorOffset + i) % COLORS) + COLORS) % COLORS];

		// Bidang celup: pita horizontal bertepi ombak yang menumpuk ke bawah.
		// Tinggi pita dibatasi seper-tujuh tinggi kanvas supaya kelima warna
		// selalu muncul, walau kanvasnya lebar dan pendek. Tepi bawah pita
		// rata dan tertutup pita berikutnya, jadi tidak ada celah latar.
		const bandH = Math.max(1, Math.min(cell * 0.45, height / 7));
		const bandAmp = bandH * (0.1 + 0.28 * curve);
		const bandSegments = clamp(Math.round(width / (cell * 0.3)), 8, 40);
		const bands = new Array<string>(COLORS).fill('');
		for (let i = 0, y = -bandH; y < height; i++, y += bandH) {
			let d = '';
			for (let s = 0; s <= bandSegments; s++) {
				const x = -cell * 0.2 + ((width + cell * 0.4) * s) / bandSegments;
				const top = y + Math.sin((x / (cell * 1.7)) * TAU + bandPhase + i * 0.65) * bandAmp;
				d += `${s === 0 ? 'M' : 'L'}${px(x)} ${px(top)} `;
			}
			d +=
				`L${num(width + cell * 0.2)} ${num(y + bandH + bandAmp + 2)} ` +
				`L${num(-cell * 0.2)} ${num(y + bandH + bandAmp + 2)} Z`;
			bands[i % COLORS] += d;
		}

		// Simpul-simpul jelujur dalam grid berselang setengah sel. Semua
		// geometri sejenis digabung jadi satu path per peran, jadi jumlah
		// elemen tetap kecil berapa pun jumlah simpulnya.
		const pools = new Array<string>(COLORS).fill('');
		const dots = new Array<string>(COLORS).fill('');
		let rays = '';
		let rings = '';
		let centers = '';
		const rowYs: number[] = [];
		let row = 0;
		for (let cy = -pitchY + phaseY; cy - pitchY < height; cy += pitchY, row++) {
			rowYs.push(cy);
			const rowShift = (row % 2) * (cell / 2);
			let col = 0;
			for (let cx = -cell + phaseX + rowShift; cx - cell < width; cx += cell, col++) {
				// Seed: putaran berkas, fase lobus, skala, dan goyangan genangan
				// serta panjang tiap sinar, seperti jahitan tangan.
				const rotation = rng() * TAU;
				const lobe = rng() * TAU;
				const scale = 0.94 + rng() * 0.12;
				pools[(row + col + 2) % COLORS] += poolPath(cx, cy, cell * 0.52 * spread * scale, rng);
				for (let k = 0; k < BUNDLES; k++) {
					const bundleAngle = rotation + (k / BUNDLES) * TAU;
					// Panjang tiga lobus: berkas di puncak lobus memanjang, di
					// antaranya memendek, membentuk kelopak kambang.
					const bundleLength =
						cell * 0.42 * spread * scale * (0.78 + 0.22 * Math.cos(3 * bundleAngle + lobe));
					for (const side of [-1, 1]) {
						const angle = bundleAngle + side * 0.055;
						const length = bundleLength * (0.9 + rng() * 0.2);
						const start = cell * 0.1;
						// Titik kontrol digeser menyudut sebanding curve: sinar
						// melengkung searah putaran, makin kuat makin berpilin.
						const ctrlAngle = angle + curve * 0.5;
						const ctrlRadius = start + length * 0.55;
						rays +=
							`M${px(cx + Math.cos(angle) * start)} ${px(cy + Math.sin(angle) * start)} ` +
							`Q${px(cx + Math.cos(ctrlAngle) * ctrlRadius)} ` +
							`${px(cy + Math.sin(ctrlAngle) * ctrlRadius)} ` +
							`${px(cx + Math.cos(angle) * (start + length))} ` +
							`${px(cy + Math.sin(angle) * (start + length))} `;
					}
				}
				rings += circlePath(cx, cy, cell * 0.15 * spread * scale);
				centers += circlePath(cx, cy, cell * 0.06 * scale);
				dots[(row + col) % COLORS] += circlePath(cx, cy, cell * 0.03 * scale);
			}
		}

		// Baris jelujur berombak yang merangkai simpul sebaris, plus baris
		// tipis di tengah antarbaris. Amplitudonya ikut curve.
		const waveSegments = clamp(Math.round(width / (cell * 0.18)), 12, 64);
		const waveRow = (baseY: number, phase: number) => {
			let d = '';
			for (let s = 0; s <= waveSegments; s++) {
				const x = -cell * 0.2 + ((width + cell * 0.4) * s) / waveSegments;
				const y =
					baseY +
					Math.sin((x / (cell * 0.85)) * TAU + wavePhase + phase) * cell * (0.03 + 0.13 * curve);
				d += `${s === 0 ? 'M' : 'L'}${px(x)} ${px(y)} `;
			}
			return d;
		};
		let mainRows = '';
		let thinRows = '';
		rowYs.forEach((cy, i) => {
			mainRows += waveRow(cy, i * 1.3);
			thinRows += waveRow(cy + pitchY / 2, i * 1.3 + 0.9);
		});

		const thread = Math.max(1.1, cell * 0.04);
		const stitch = `${num(cell * 0.11)} ${num(cell * 0.045)}`;
		const stitchAttrs = {
			fill: 'none',
			stroke: background,
			'stroke-linecap': 'round',
			'stroke-dasharray': stitch
		};

		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (bands[i]) out += el('path', { d: bands[i], fill: color(i), 'fill-opacity': 0.92 });
		}
		for (let i = 0; i < COLORS; i++) {
			if (pools[i]) out += el('path', { d: pools[i], fill: color(i), 'fill-opacity': 0.16 });
		}
		out += el('path', {
			d: thinRows,
			...stitchAttrs,
			'stroke-width': thread * 0.55,
			'stroke-dasharray': `${num(cell * 0.06)} ${num(cell * 0.045)}`,
			'stroke-opacity': 0.7
		});
		out += el('path', {
			d: mainRows,
			...stitchAttrs,
			'stroke-width': thread * 0.8,
			'stroke-opacity': 0.9
		});
		out += el('path', { d: rays, ...stitchAttrs, 'stroke-width': thread });
		out += el('path', {
			d: rings,
			...stitchAttrs,
			'stroke-width': thread * 0.85,
			'stroke-dasharray': `${num(cell * 0.13)} ${num(cell * 0.065)}`
		});
		out += el('path', { d: centers, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (dots[i]) out += el('path', { d: dots[i], fill: color(i) });
		}
		return out;
	}
};

export default sasirangan;
