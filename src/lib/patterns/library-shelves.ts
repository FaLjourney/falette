import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 4 };
const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 30, step: 1, default: 16 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilah rangka rak dan punggung buku. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Rak buku bertingkat memenuhi bingkai: punggung buku tegak aneka tinggi
 * dan lebar di tiap tingkat, diselingi celah kosong, buku yang miring
 * bersandar ke kelompok sebelahnya, dan tumpukan buku rebah. `spread`
 * mengatur seberapa liar susunannya — 0 rapi seragam, 1 banyak celah,
 * kemiringan, dan perbedaan tinggi.
 */
const libraryShelves: PatternModule = {
	id: 'library-shelves',
	name: 'Library Shelves',
	category: 'geometry',
	params: { layers: LAYERS, density: DENSITY, spread: SPREAD },
	// Tingkat dan buku lebih sedikit, susunan lebih liar, supaya celah dan
	// buku miringnya tetap terbaca di thumbnail.
	thumbParams: { layers: 3, density: 10, spread: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const density = Number(params.density);
		const spread = clamp(Number(params.spread), 0, 1);
		const unit = Math.min(width, height);
		// Seed: rotasi warna latar tingkat rak.
		const colorOffset = Math.floor(rng() * COLORS);

		// Warna tergelap jadi rangka rak (papan dan tiang samping), sisanya
		// jadi punggung buku; warna rangka sesekali ikut jadi buku supaya
		// kelima warna palet tetap muncul.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const frameFill = sorted[0];
		const bookFills = [sorted[1], sorted[2], sorted[3], sorted[4], sorted[0]];
		const bookWeights = [0.26, 0.26, 0.24, 0.16, 0.08];
		let lastFill = '';
		const pickFill = () => {
			for (let attempt = 0; attempt < 4; attempt++) {
				let roll = rng();
				let fill = bookFills[bookFills.length - 1];
				for (let i = 0; i < bookFills.length; i++) {
					if (roll < bookWeights[i]) {
						fill = bookFills[i];
						break;
					}
					roll -= bookWeights[i];
				}
				if (fill !== lastFill || attempt === 3) {
					lastFill = fill;
					return fill;
				}
			}
			return bookFills[0];
		};

		const frameW = clamp(unit * 0.028, 6, 42);
		const innerL = frameW;
		const innerR = width - frameW;
		const innerW = Math.max(1, innerR - innerL);
		const rowH = height / layers;
		const boardT = clamp(rowH * 0.075, 5, 44);
		// Density adalah jumlah buku per tingkat pada kanvas persegi; kanvas
		// lebar menampung lebih banyak, kanvas sempit lebih sedikit, jadi
		// lebar punggung buku tetap sebanding dengan tinggi tingkatnya.
		// Batas lebar relatif tinggi tingkat menjaga proporsi buku pada
		// kombinasi ekstrem (mis. banyak tingkat + density rendah).
		const aspectScale = clamp(width / height, 0.55, 1.85);
		const avgW = clamp(innerW / (density * aspectScale), rowH * 0.09, rowH * 0.55);
		const seam = clamp(avgW * 0.045, 0.75, 3);
		const strokeW = clamp(unit * 0.002, 0.75, 2.5);
		const availH = Math.max(1, rowH - boardT - rowH * 0.08);

		/** Satu punggung buku tegak/miring beserta pita atau label punggungnya. */
		const book = (x: number, baseline: number, bw: number, bh: number, angle: number) => {
			const fill = pickFill();
			const y = baseline - bh;
			let inner = el('rect', {
				x: x + seam / 2,
				y,
				width: Math.max(1, bw - seam),
				height: bh,
				fill,
				stroke: '#000000',
				'stroke-width': strokeW,
				'stroke-opacity': 0.16
			});
			// Pita timbul dekat ujung atas/bawah punggung, atau satu label
			// di tengah; warna latar tembus supaya kontras di buku apa pun.
			if (bw > unit * 0.016) {
				const bandH = clamp(bh * 0.024, 1.5, 7);
				const bandX = x + bw * 0.2;
				const bandW = bw * 0.6;
				if (rng() < 0.35) {
					inner += el('rect', {
						x: bandX,
						y: y + bh * 0.3,
						width: bandW,
						height: bh * 0.17,
						fill: background,
						'fill-opacity': 0.45
					});
				} else {
					inner += el('rect', {
						x: bandX,
						y: y + bh * 0.1,
						width: bandW,
						height: bandH,
						fill: background,
						'fill-opacity': 0.5
					});
					inner += el('rect', {
						x: bandX,
						y: y + bh * 0.86,
						width: bandW,
						height: bandH,
						fill: background,
						'fill-opacity': 0.5
					});
				}
			}
			if (angle === 0) return inner;
			// Miring bertumpu pada sudut bawah searah miringnya: ke kanan
			// berporos sudut kanan bawah, ke kiri sudut kiri bawah. Sudut
			// bawah seberangnya terangkat dari papan, jadi tak ada bagian
			// buku yang menembus papan pada sudut dan lebar berapa pun.
			const pivotX = angle > 0 ? x + bw - seam / 2 : x + seam / 2;
			return el('g', { transform: `rotate(${angle} ${pivotX} ${baseline})` }, inner);
		};

		let out = el('rect', { width, height, fill: background });

		for (let layer = 0; layer < layers; layer++) {
			const rowTop = layer * rowH;
			const baseline = rowTop + rowH - boardT;
			// Latar tingkat berwarna palet bergiliran tipis, plus teduh di
			// bawah papan atasnya supaya rak terasa berongga.
			out += el('rect', {
				x: innerL,
				y: rowTop,
				width: innerW,
				height: rowH - boardT,
				fill: colors[(layer + colorOffset) % COLORS],
				'fill-opacity': 0.1
			});
			out += el('rect', {
				x: innerL,
				y: rowTop,
				width: innerW,
				height: rowH * 0.1,
				fill: '#000000',
				'fill-opacity': 0.07
			});

			let cursor = innerL;
			let forceUpright = false;
			let lastWasGap = false;
			// Segmen demi segmen sampai tingkat penuh; batas iterasi menjaga
			// jumlah elemen tetap jauh di bawah 3000 pada parameter maksimum.
			for (let guard = 0; guard < 220; guard++) {
				const remaining = innerR - cursor;
				if (remaining < avgW * 0.45) break;
				const roll = rng();
				const gapChance = lastWasGap ? 0 : 0.03 + 0.15 * spread;
				const leanChance = 0.02 + 0.16 * spread;
				const stackChance = 0.02 + 0.12 * spread;

				if (!forceUpright && roll < gapChance && remaining > avgW * 2.2) {
					// Celah kosong: ruang napas di antara kelompok buku.
					cursor += Math.min(remaining - avgW, avgW * lerp(0.8, 1.2 + rng() * 2.2, spread));
					lastWasGap = true;
					continue;
				}
				if (
					!forceUpright &&
					roll < gapChance + leanChance &&
					remaining > avgW * 2.4 &&
					cursor > innerL + avgW * 0.5
				) {
					// Buku miring bersandar ke kelompok berikutnya (atau
					// sebelumnya); tapak yang dicadangkan selebar jangkauan
					// ujung atasnya, dan segmen sesudahnya dipaksa tegak
					// supaya ada sandarannya.
					const bw = avgW * lerp(0.95, 0.7 + rng() * 0.7, spread);
					let bh = availH * lerp(lerp(0.84, 0.6, spread), lerp(0.88, 0.92, spread), rng());
					const leanLeft = rng() < 0.4;
					const degrees = lerp(4 + rng() * 2, 9 + rng() * 10, spread);
					const radians = (degrees * Math.PI) / 180;
					const sin = Math.sin(radians);
					const cos = Math.cos(radians);
					// Sudut atas terjauh dari poros tingginya bh·cos + lebar·sin
					// di atas papan; pangkas bh supaya sudut itu tak menyentuh
					// papan tingkat di atasnya (buku lebar + miring tajam).
					bh = Math.min(bh, (availH - (bw - seam) * sin) / cos);
					const footprint = bw * cos + bh * sin;
					if (footprint < remaining - avgW * 0.8) {
						// Letakkan poros tumpuannya supaya rentang mendatar buku
						// miring persis selebar footprint mulai dari cursor:
						// miring kiri ujung atasnya di cursor, miring kanan
						// sudut bawah terangkatnya di cursor.
						const x = leanLeft
							? cursor + bh * sin - seam / 2
							: cursor + (bw - seam) * cos - bw + seam / 2;
						out += book(x, baseline, bw, bh, leanLeft ? -degrees : degrees);
						cursor += footprint;
						forceUpright = !leanLeft;
						lastWasGap = false;
						continue;
					}
				}
				if (!forceUpright && roll < gapChance + leanChance + stackChance && remaining > avgW * 3) {
					// Tumpukan buku rebah: punggung menghadap penonton,
					// lebarnya bergeser sedikit antar buku.
					const stackW = Math.min(remaining - avgW * 0.8, avgW * lerp(2.1, 3.1, rng()));
					const count = 2 + Math.floor(rng() * 3);
					const totalH = availH * lerp(0.34, 0.6, rng());
					let y = baseline;
					for (let i = 0; i < count; i++) {
						const th = (totalH / count) * lerp(0.85, 1.15, rng());
						const inset = rng() * stackW * 0.08;
						y -= th;
						out += el('rect', {
							x: cursor + inset + seam / 2,
							y,
							width: Math.max(1, stackW - inset * 2 - seam),
							height: Math.max(1, th - seam * 0.6),
							fill: pickFill(),
							stroke: '#000000',
							'stroke-width': strokeW,
							'stroke-opacity': 0.16
						});
						out += el('rect', {
							x: cursor + inset + stackW * 0.07,
							y: y + th * 0.3,
							width: clamp(stackW * 0.035, 1.5, 6),
							height: th * 0.4,
							fill: background,
							'fill-opacity': 0.5
						});
					}
					cursor += stackW + seam;
					lastWasGap = false;
					continue;
				}

				// Buku tegak biasa; buku terakhir tingkat mengisi sisa ruang
				// persis supaya tepi kanan rak rapi.
				let bw = avgW * lerp(1, 0.55 + rng() * 1.15, spread);
				if (remaining - bw < avgW * 0.75) bw = remaining;
				bw = Math.min(bw, remaining);
				const bh = availH * lerp(lerp(0.86, 0.58, spread), lerp(0.9, 0.97, spread), rng());
				out += book(cursor, baseline, bw, bh, 0);
				cursor += bw;
				forceUpright = false;
				lastWasGap = false;
			}

			// Papan rak: muka papan warna rangka, garis cahaya di tepinya,
			// dan bayangan jatuh ke tingkat di bawahnya.
			out += el('rect', { x: 0, y: baseline, width, height: boardT, fill: frameFill });
			out += el('rect', {
				x: 0,
				y: baseline,
				width,
				height: clamp(boardT * 0.16, 1, 4),
				fill: background,
				'fill-opacity': 0.35
			});
			if (layer < layers - 1) {
				out += el('rect', {
					x: 0,
					y: baseline + boardT,
					width,
					height: clamp(rowH * 0.045, 2, 14),
					fill: '#000000',
					'fill-opacity': 0.14
				});
			}
		}

		// Tiang samping dan papan atas menutup rangka rak di tepi bingkai.
		out += el('rect', { x: 0, y: 0, width: frameW, height, fill: frameFill });
		out += el('rect', { x: width - frameW, y: 0, width: frameW, height, fill: frameFill });
		out += el('rect', { x: 0, y: 0, width, height: boardT * 0.9, fill: frameFill });
		return out;
	}
};

export default libraryShelves;
