import { gamutMap, hexToOklab, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.65, max: 1.35, step: 0.05, default: 1 };

const COLORS = 5;
// Enam kelopak kambang per simpul, digambar sebagai outline jelujur saja:
// bentuknya lahir dari garis jahitan yang menahan celupan, bukan sinar
// penuh dari tengah seperti laba-laba.
const PETALS = 6;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Koordinat path dibulatkan ke piksel utuh: selisihnya di bawah setengah
// piksel, tapi data path jauh lebih pendek.
const px = (n: number) => String(Math.round(n));

/** Subpath lingkaran penuh dari dua busur, untuk pusat simpul. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${px(cx - r)} ${px(cy)} A${num(r)} ${num(r)} 0 1 0 ${px(cx + r)} ${px(cy)} ` +
		`A${num(r)} ${num(r)} 0 1 0 ${px(cx - r)} ${px(cy)} Z`
	);
}

/**
 * Sasirangan: kain celup ikat Banjar. Bidang celupnya pita lebar bertepi
 * ombak yang tenang; di atasnya jelujur benang warna latar (bagian kain yang
 * tak terwarnai) membentuk kelopak kambang dan baris ombak di antarbaris.
 * Lightness tiap warna celup dijaga cukup jauh dari latar dan kromanya
 * sedikit diredam, supaya benang selalu terbaca di semua pita — termasuk
 * slot palet yang nyaris sewarna latar — dan medannya tidak jadi pelangi.
 */
const sasirangan: PatternModule = {
	id: 'sasirangan',
	name: 'Sasirangan',
	category: 'tiles-textiles',
	params: { density: DENSITY, curve: CURVE, spread: SPREAD },
	// Simpul besar di thumbnail supaya kelopak jelujurnya tetap terbaca
	// sebagai bunga, bukan bintik.
	thumbParams: { density: 3, curve: 0.7, spread: 1.15 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = clamp(Math.round(Number(params.density)), DENSITY.min, DENSITY.max);
		const curve = clamp(Number(params.curve), CURVE.min, CURVE.max);
		const spread = clamp(Number(params.spread), SPREAD.min, SPREAD.max);
		// Sel dari lebar per density, tapi dibatasi luas (jumlah simpul tetap
		// wajar) dan dibatasi dari tinggi serta lebar: pada rasio ekstrem
		// 7680×320 sel mengikuti tinggi, bukan lebar, jadi simpul dan benang
		// tidak membengkak melebihi kanvas pendeknya.
		const cell = Math.min(
			Math.max(width / density, Math.sqrt((width * height) / 120)),
			height / 2.2,
			width / 1.9
		);
		const pitchY = cell * 1.08;

		// Seed: geseran peran warna, fase grid simpul, dan fase ombak celupan.
		const colorOffset = Math.floor(rng() * COLORS);
		const phaseX = rng() * cell;
		const phaseY = rng() * pitchY;
		const bandPhase = rng() * TAU;
		const wavePhase = rng() * TAU;

		// Warna celup: hue palet dipertahankan, lightness dijepit ke pita
		// tengah yang berjarak aman dari latar, kroma diredam sedikit.
		const bgLight = hexToOklab(background.slice(1)).L > 0.5;
		const dye = colors.map((hex) => {
			const lab = hexToOklab(hex.slice(1));
			const L = bgLight ? clamp(lab.L, 0.38, 0.68) : clamp(lab.L, 0.54, 0.78);
			return `#${oklabToHex(gamutMap({ L, a: lab.a * 0.88, b: lab.b * 0.88 }))}`;
		});
		const color = (i: number) => dye[(((colorOffset + i) % COLORS) + COLORS) % COLORS];

		// Bidang celup: pita horizontal lebar bertepi ombak landai yang
		// menumpuk ke bawah. Tingginya sekitar seperenam kanvas (dibatasi
		// sel) supaya hanya beberapa bidang warna yang tampil, bukan deret
		// garis pelangi; pada kanvas pendek tetap muat beberapa pita.
		const bandH = Math.min(clamp(height / 6, cell * 1.15, cell * 2.8), height / 3);
		const bandAmp = bandH * (0.03 + 0.09 * curve);
		const bandSegments = clamp(Math.round(width / (cell * 0.45)), 8, 36);
		const bands = new Array<string>(COLORS).fill('');
		for (let i = 0, y = -bandAmp - 2; y < height; i++, y += bandH) {
			let d = '';
			for (let s = 0; s <= bandSegments; s++) {
				const x = -cell * 0.2 + ((width + cell * 0.4) * s) / bandSegments;
				const top = y + Math.sin((x / (cell * 3.2)) * TAU + bandPhase + i * 0.65) * bandAmp;
				d += `${s === 0 ? 'M' : 'L'}${px(x)} ${px(top)} `;
			}
			d +=
				`L${num(width + cell * 0.2)} ${num(y + bandH + bandAmp + 2)} ` +
				`L${num(-cell * 0.2)} ${num(y + bandH + bandAmp + 2)} Z`;
			bands[i % COLORS] += d;
		}

		// Simpul-simpul kambang dalam grid berselang setengah sel. Semua
		// geometri sejenis digabung jadi satu path, jadi jumlah elemen tetap
		// kecil berapa pun jumlah simpulnya. Simpul yang kelopaknya sama
		// sekali di luar kanvas dilewati.
		let petals = '';
		let centers = '';
		const rowYs: number[] = [];
		let row = 0;
		for (let cy = -pitchY + phaseY; cy - pitchY < height; cy += pitchY, row++) {
			if (cy < -cell * 0.5 || cy > height + cell * 0.5) continue;
			rowYs.push(cy);
			const rowShift = (row % 2) * (cell / 2);
			for (let cx = -cell + phaseX + rowShift; cx - cell < width; cx += cell) {
				if (cx < -cell * 0.5 || cx > width + cell * 0.5) continue;
				// Seed: putaran bunga dan skala, seperti jahitan tangan.
				const rotation = rng() * TAU;
				const scale = 0.95 + rng() * 0.1;
				const reach = cell * 0.34 * spread * scale;
				const inner = cell * 0.075 * spread * scale;
				// Kelopak melengkung searah putaran sebanding curve: lurus
				// saat 0, berpilin lembut saat 1 — tidak sampai pinwheel.
				const bend = curve * 0.38;
				for (let k = 0; k < PETALS; k++) {
					const angle = rotation + (k / PETALS) * TAU;
					// Kelopak berselang panjang-pendek dan bergojangan seed.
					const tip = reach * (1 + 0.07 * Math.cos(3 * (angle - rotation))) * (0.94 + rng() * 0.12);
					const baseAngle = angle + bend * 0.3;
					const tipAngle = angle + bend;
					const ctrlRadius = inner + tip * 0.58;
					const halfWidth = 0.34;
					const point = (a: number, r: number) =>
						`${px(cx + Math.cos(a) * r)} ${px(cy + Math.sin(a) * r)}`;
					petals +=
						`M${point(baseAngle, inner)} ` +
						`Q${point(angle - halfWidth + bend * 0.7, ctrlRadius)} ${point(tipAngle, tip)} ` +
						`Q${point(angle + halfWidth + bend * 0.7, ctrlRadius)} ${point(baseAngle, inner)} `;
				}
				centers += circlePath(cx, cy, cell * 0.045 * spread * scale);
			}
		}

		// Baris jelujur ombak di tengah antarbaris simpul, tipis dan renggang.
		const waveSegments = clamp(Math.round(width / (cell * 0.3)), 10, 48);
		let waves = '';
		rowYs.forEach((cy, i) => {
			if (i === rowYs.length - 1) return;
			const baseY = cy + pitchY / 2;
			for (let s = 0; s <= waveSegments; s++) {
				const x = -cell * 0.2 + ((width + cell * 0.4) * s) / waveSegments;
				const y =
					baseY +
					Math.sin((x / (cell * 1.6)) * TAU + wavePhase + i * 1.3) * cell * (0.02 + 0.1 * curve);
				waves += `${s === 0 ? 'M' : 'L'}${px(x)} ${px(y)} `;
			}
		});

		// Benang tipis dengan celah dash panjang: jahitan terbaca sebagai
		// tusukan terpisah, bukan garis utuh yang menyatu jadi bundel.
		const thread = Math.max(1, cell * 0.024);
		const stitchAttrs = {
			fill: 'none',
			stroke: background,
			'stroke-linecap': 'round'
		};

		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (bands[i]) out += el('path', { d: bands[i], fill: color(i), 'fill-opacity': 0.96 });
		}
		if (waves)
			out += el('path', {
				d: waves,
				...stitchAttrs,
				'stroke-width': thread * 0.7,
				'stroke-dasharray': `${num(cell * 0.07)} ${num(cell * 0.08)}`,
				'stroke-opacity': 0.55
			});
		out += el('path', {
			d: petals,
			...stitchAttrs,
			'stroke-width': thread,
			'stroke-dasharray': `${num(cell * 0.09)} ${num(cell * 0.075)}`
		});
		out += el('path', { d: centers, fill: background });
		return out;
	}
};

export default sasirangan;
