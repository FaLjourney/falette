import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.15,
	max: 0.85,
	step: 0.05,
	default: 0.45
};

const COLORS = 5;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Gear {
	x: number;
	y: number;
	/** Jumlah gigi; jari-jari pitch = module * teeth / 2. */
	teeth: number;
	/** Sudut pusat gigi ke-0. */
	phase: number;
	color: number;
	children: number;
}

/**
 * Roda gigi yang saling mengait. Semua roda memakai module yang sama, jadi
 * rasio putar pasangan mana pun persis rasio jumlah giginya, dan jarak pusat
 * pasangan yang mengait sama dengan jumlah jari-jari pitch-nya.
 */
const gears: PatternModule = {
	id: 'gears',
	name: 'Gears',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, thickness: THICKNESS },
	// Roda lebih sedikit dan pelek lebih tebal supaya gigi terbaca di thumbnail.
	thumbParams: { density: 5, size: 1.15, thickness: 0.55 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const thickness = Number(params.thickness);

		// Module bersama: ukuran gigi sama di semua roda. Skala mengikuti luas
		// kanvas dan dibagi akar kepadatan, jadi roda yang lebih banyak menjadi
		// lebih kecil dan total bidangnya kurang lebih tetap.
		const module_ = (Math.sqrt(width * height) * 0.05 * size) / Math.sqrt(density);
		const pitchRadius = (teeth: number) => (module_ * teeth) / 2;
		// Ujung gigi tidak mencapai dasar celah lawannya (addendum < dedendum),
		// jadi gigi yang masuk celah tidak pernah menabrak dasarnya.
		const addendum = module_ * 0.8;
		const dedendum = module_ * 1.05;
		const tipRadius = (teeth: number) => pitchRadius(teeth) + addendum;

		// Seed: posisi dan ukuran roda pertama, fasenya, dan geseran warna.
		const colorOffset = Math.floor(rng() * COLORS);
		const firstTeeth = [22, 24, 28][Math.floor(rng() * 3)];
		const placed: Gear[] = [
			{
				x: width / 2 + (rng() - 0.5) * width * 0.16,
				y: height / 2 + (rng() - 0.5) * height * 0.16,
				teeth: firstTeeth,
				phase: rng() * TAU,
				color: colorOffset,
				children: 0
			}
		];

		const toothChoices = [12, 14, 16, 18, 20, 22, 24];

		// Grid titik sampel untuk menilai cakupan: cover[i] adalah jarak titik
		// ke lingkaran ujung gigi terdekat (negatif bila sudah tertutup roda).
		const cols = clamp(Math.round(14 * Math.sqrt(width / height)), 8, 20);
		const rows = clamp(Math.round(14 * Math.sqrt(height / width)), 8, 20);
		const samples: [number, number][] = [];
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				samples.push([((col + 0.5) / cols) * width, ((row + 0.5) / rows) * height]);
			}
		}
		const cover = samples.map(
			([sx, sy]) => Math.hypot(sx - placed[0].x, sy - placed[0].y) - tipRadius(firstTeeth)
		);
		// Nilai cakupan jenuh begitu titik tertutup roda, jadi calon hanya
		// diuntungkan bila menutup titik yang masih kosong; kedekatan semata
		// dengan bidang yang sudah terisi hampir tidak memberi nilai.
		const coverValue = (d: number) => Math.exp(-Math.max(d, 0) / (module_ * 2.5));

		// Roda berikutnya selalu mengait ke satu induk yang sudah terpasang
		// (pohon), jadi fase setiap pasangan bisa ditetapkan persis saat roda
		// diletakkan. Calon yang lingkaran ujung giginya menyentuh roda lain
		// selain induknya ditolak, sehingga tidak ada tumpang tindih tak
		// terencana. Dari calon yang sah dipilih yang paling menambah cakupan
		// bidang kosong, supaya roda menyebar mengisi kanvas di rasio apa pun
		// dan tidak membentuk satu rantai diagonal.
		for (let count = 1; count < density; count++) {
			let best: { gear: Gear; parent: Gear; score: number } | null = null;
			for (let attempt = 0; attempt < 64; attempt++) {
				// Putaran kedua memaksa roda terkecil bila ukuran biasa tak muat.
				const teeth = attempt < 48 ? toothChoices[Math.floor(rng() * toothChoices.length)] : 10;
				const parent = placed[Math.floor(rng() * placed.length)];
				const angle = rng() * TAU;
				const distance = pitchRadius(parent.teeth) + pitchRadius(teeth);
				const x = parent.x + Math.cos(angle) * distance;
				const y = parent.y + Math.sin(angle) * distance;
				const tip = tipRadius(teeth);
				if (x < -tip * 0.45 || x > width + tip * 0.45) continue;
				if (y < -tip * 0.45 || y > height + tip * 0.45) continue;
				let clear = true;
				for (const other of placed) {
					if (other === parent) continue;
					const gap = Math.hypot(x - other.x, y - other.y) - tip - tipRadius(other.teeth);
					if (gap < module_ * 0.2) {
						clear = false;
						break;
					}
				}
				if (!clear) continue;
				// Fase anak dari syarat kait roda luar:
				// N_induk*(θ-φ_induk) + N_anak*((θ+π)-φ_anak) ≡ π (mod 2π),
				// artinya gigi induk yang mengarah ke anak selalu berhadapan
				// dengan celah anak, dan sebaliknya.
				const phase = angle + Math.PI - (Math.PI - parent.teeth * (angle - parent.phase)) / teeth;
				let gain = 0;
				for (let i = 0; i < samples.length; i++) {
					const d = Math.hypot(samples[i][0] - x, samples[i][1] - y) - tip;
					gain += coverValue(d) - coverValue(cover[i]);
				}
				gain /= samples.length;
				const inside = Math.min(x, width - x) / width + Math.min(y, height - y) / height;
				const score = gain * 20 + inside * 0.3 - parent.children * 0.05 + rng() * 0.02;
				if (!best || score > best.score) {
					best = {
						parent,
						score,
						gear: {
							x,
							y,
							teeth,
							phase,
							// Warna anak tidak pernah sama dengan induknya.
							color: (parent.color + 1 + Math.floor(rng() * (COLORS - 1))) % COLORS,
							children: 0
						}
					};
				}
			}
			if (!best) break;
			best.parent.children++;
			placed.push(best.gear);
			const tip = tipRadius(best.gear.teeth);
			for (let i = 0; i < samples.length; i++) {
				const d = Math.hypot(samples[i][0] - best.gear.x, samples[i][1] - best.gear.y) - tip;
				if (d < cover[i]) cover[i] = d;
			}
		}

		let out = el('rect', { width, height, fill: background });
		for (const gear of placed) {
			const fill = colors[gear.color];
			const pitch = pitchRadius(gear.teeth);
			const tip = pitch + addendum;
			const root = pitch - dedendum;
			const at = (r: number, angle: number) =>
				`${num(gear.x + Math.cos(angle) * r)} ${num(gear.y + Math.sin(angle) * r)}`;

			// Gigi trapesium dengan kelonggaran (backlash): lebar gigi di
			// lingkaran pitch sekitar 0,39 langkah sudut dan celah dasarnya
			// lebih lebar dari ujung gigi lawan, jadi sisi gigi yang mengait
			// tidak saling menembus, termasuk pasangan roda terkecil.
			const step = TAU / gear.teeth;
			const tipHalf = step * 0.15;
			const rootHalf = step * 0.25;
			let d = '';
			for (let tooth = 0; tooth < gear.teeth; tooth++) {
				const centre = gear.phase + tooth * step;
				const next = centre + step;
				d +=
					`${tooth === 0 ? 'M' : 'L'}${at(root, centre - rootHalf)}` +
					`L${at(tip, centre - tipHalf)}` +
					`A${num(tip)} ${num(tip)} 0 0 1 ${at(tip, centre + tipHalf)}` +
					`L${at(root, centre + rootHalf)}` +
					`A${num(root)} ${num(root)} 0 0 1 ${at(root, next - rootHalf)}`;
			}
			out += el('path', { d: `${d}Z`, fill });

			// Pelek: thickness menentukan tebal cincin antara dasar gigi dan
			// lubang dalam. Lubang tidak pernah mencapai ujung gigi lawan yang
			// masuk celah (jari-jarinya di bawah pitch - addendum), jadi
			// menggambar lubang tidak menghapus gigi tetangga.
			const rim = root * (0.1 + 0.55 * thickness);
			const inner = root - rim;
			const hub = root * (0.16 + 0.1 * thickness);
			out += el('circle', { cx: gear.x, cy: gear.y, r: inner, fill: background });

			// Jari-jari penghubung pelek ke hub, lebarnya ikut thickness.
			const spokes = clamp(Math.round(gear.teeth / 5), 3, 6);
			const spokeHalf = ((0.3 + 0.55 * thickness) * module_) / 2;
			let spokePath = '';
			for (let spoke = 0; spoke < spokes; spoke++) {
				const angle = gear.phase + step / 2 + (spoke * TAU) / spokes;
				const ux = Math.cos(angle);
				const uy = Math.sin(angle);
				const px = -uy * spokeHalf;
				const py = ux * spokeHalf;
				spokePath +=
					`M${num(gear.x + ux * hub * 0.6 + px)} ${num(gear.y + uy * hub * 0.6 + py)}` +
					`L${num(gear.x + ux * (inner + rim * 0.3) + px)} ${num(gear.y + uy * (inner + rim * 0.3) + py)}` +
					`L${num(gear.x + ux * (inner + rim * 0.3) - px)} ${num(gear.y + uy * (inner + rim * 0.3) - py)}` +
					`L${num(gear.x + ux * hub * 0.6 - px)} ${num(gear.y + uy * hub * 0.6 - py)}Z`;
			}
			out += el('path', { d: spokePath, fill });

			// Baut kecil di tengah pelek, searah jari-jari.
			const boltRadius = Math.max(0.8, rim * 0.16);
			for (let spoke = 0; spoke < spokes; spoke++) {
				const angle = gear.phase + step / 2 + (spoke * TAU) / spokes;
				const r = inner + rim / 2;
				out += el('circle', {
					cx: gear.x + Math.cos(angle) * r,
					cy: gear.y + Math.sin(angle) * r,
					r: boltRadius,
					fill: background
				});
			}

			// Hub kontras dan lubang poros di tengahnya.
			out += el('circle', {
				cx: gear.x,
				cy: gear.y,
				r: hub,
				fill: colors[(gear.color + 2) % COLORS]
			});
			out += el('circle', {
				cx: gear.x,
				cy: gear.y,
				r: Math.max(1, hub * 0.34),
				fill: background
			});
		}
		return out;
	}
};

export default gears;
