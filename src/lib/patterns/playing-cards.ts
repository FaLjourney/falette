import { deltaEOK, gamutMap, hexToOklab, oklabToHex, type Oklab } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1.3, step: 0.05, default: 1 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 32, step: 1, default: 14 };

const COLORS = 5;
/** Batas kartu supaya elemen SVG tetap jauh di bawah 3000 di rasio ekstrem. */
const MAX_CARDS = 240;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilah muka dan tinta kartu. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Luminansi relatif WCAG dari `#rrggbb`, untuk rasio kontras lambang vs muka. */
function relativeLuminance(hex: string): number {
	const channel = (i: number) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrastRatio(a: string, b: string): number {
	const la = relativeLuminance(a);
	const lb = relativeLuminance(b);
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const labHex = (lab: Oklab) => `#${oklabToHex(gamutMap(lab))}`;

/**
 * Geser lightness OKLab warna menjauhi muka kartu (ke arah gelap, hue dan
 * kroma dipertahankan) sampai rasio kontrasnya mencapai target. Palet
 * pastel dan varian gelap hasil cerminan engine membuat warna tergelap pun
 * nyaris seterang muka, jadi tanpa guard ini lambang tenggelam di muka.
 */
function darkenAway(hex: string, face: string, target: number): Oklab {
	const lab = hexToOklab(hex.slice(1));
	while (contrastRatio(labHex(lab), face) < target && lab.L > 0.04) lab.L -= 0.01;
	return lab;
}

/** Empat suit kartu remi: sekop, hati, keriting, wajik. */
type Suit = 0 | 1 | 2 | 3;

/** Satu lingkaran sebagai subpath, jadi suit keriting tetap satu elemen. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)},${num(cy)}a${num(r)},${num(r)} 0 1,0 ${num(2 * r)},0` +
		`a${num(r)},${num(r)} 0 1,0 ${num(-2 * r)},0Z`
	);
}

/** Tangkai trapesium sekop/keriting, menimpa badan suit dengan isian sama. */
function stemPath(cx: number, cy: number, s: number): string {
	return (
		`M${num(cx - 0.13 * s)},${num(cy + 0.3 * s)}L${num(cx + 0.13 * s)},${num(cy + 0.3 * s)}` +
		`L${num(cx + 0.32 * s)},${num(cy + 0.95 * s)}L${num(cx - 0.32 * s)},${num(cy + 0.95 * s)}Z`
	);
}

/**
 * Satu suit sebagai path geometri murni (tanpa font/glyph), berpusat di
 * (cx, cy) dengan setengah-tinggi kira-kira s. Sekop adalah hati terbalik
 * bertangkai, keriting tiga lingkaran bertangkai, wajik belah ketupat.
 */
function suitPath(suit: Suit, cx: number, cy: number, s: number): string {
	if (suit === 3) {
		return (
			`M${num(cx)},${num(cy - s)}L${num(cx + 0.7 * s)},${num(cy)}` +
			`L${num(cx)},${num(cy + s)}L${num(cx - 0.7 * s)},${num(cy)}Z`
		);
	}
	if (suit === 2) {
		return (
			circlePath(cx, cy - 0.45 * s, 0.45 * s) +
			circlePath(cx - 0.43 * s, cy + 0.2 * s, 0.45 * s) +
			circlePath(cx + 0.43 * s, cy + 0.2 * s, 0.45 * s) +
			stemPath(cx, cy, s)
		);
	}
	// Hati (suit 1) menunjuk ke bawah; sekop (suit 0) cermin vertikalnya
	// plus tangkai. flip membalik sumbu y di sekitar cy.
	const flip = suit === 1 ? 1 : -1;
	const y = (dy: number) => num(cy + flip * dy * s);
	const heart =
		`M${num(cx)},${y(0.92)}` +
		`C${num(cx - 0.92 * s)},${y(0.18)} ${num(cx - 0.7 * s)},${y(-0.78)} ${num(cx - 0.38 * s)},${y(-0.78)}` +
		`C${num(cx - 0.14 * s)},${y(-0.78)} ${num(cx)},${y(-0.56)} ${num(cx)},${y(-0.36)}` +
		`C${num(cx)},${y(-0.56)} ${num(cx + 0.14 * s)},${y(-0.78)} ${num(cx + 0.38 * s)},${y(-0.78)}` +
		`C${num(cx + 0.7 * s)},${y(-0.78)} ${num(cx + 0.92 * s)},${y(0.18)} ${num(cx)},${y(0.92)}Z`;
	return suit === 1 ? heart : heart + stemPath(cx, cy, s);
}

/**
 * Susunan pip tengah ala kartu angka: as (satu suit besar) atau kisi
 * 2 kolom berisi 4/6/8 suit kecil. Posisi relatif terhadap pusat kartu
 * dalam satuan lebar kartu (x) dan tinggi kartu (y).
 */
const PIP_LAYOUTS: readonly (readonly (readonly [number, number])[])[] = [
	[[0, 0]],
	[
		[-0.2, -0.27],
		[0.2, -0.27],
		[-0.2, 0.27],
		[0.2, 0.27]
	],
	[
		[-0.2, -0.3],
		[0.2, -0.3],
		[-0.2, 0],
		[0.2, 0],
		[-0.2, 0.3],
		[0.2, 0.3]
	],
	[
		[-0.2, -0.32],
		[0.2, -0.32],
		[-0.2, -0.11],
		[0.2, -0.11],
		[-0.2, 0.11],
		[0.2, 0.11],
		[-0.2, 0.32],
		[0.2, 0.32]
	]
];

/**
 * Kartu remi tersebar miring di atas meja: kartu-kartu duduk dalam kisi
 * berjenjang yang rapi (bukan tumpukan berantakan), tiap kartu miring
 * bergantian arah dengan jitter kecil dari seed, jadi geraknya seperti
 * kartu yang baru dibagikan. Sebagian kartu tertutup menampilkan punggung
 * bermotif wajik berwarna palet; kartu terbuka bermuka terang (warna
 * terterang atau latar, mana yang lebih terang, lightness diangkat bila
 * perlu) dengan suit sudut kecil dan pip tengah — sekop/keriting memakai
 * warna tergelap, hati/wajik warna tergelap kedua, keduanya dijaga
 * kontrasnya terhadap muka dan dipisahkan satu sama lain supaya kelompok
 * hitam vs merah tidak runtuh di palet pastel atau varian gelap. Bingkai
 * dalam berputar memakai kelima warna palet bergantian.
 */
const playingCards: PatternModule = {
	id: 'playing-cards',
	name: 'Playing Cards',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, angle: ANGLE },
	// Kartu lebih sedikit dan lebih besar supaya suit sudut dan pip tengah
	// tetap terbaca di thumbnail.
	thumbParams: { density: 3, size: 1.15, angle: 18 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const angle = Number(params.angle);
		// Seed: titik awal putaran suit, warna bingkai, dan kartu tertutup.
		const suitOffset = Math.floor(rng() * 4);
		const colorOffset = Math.floor(rng() * COLORS);
		const backOffset = Math.floor(rng() * 4);

		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		// Muka kartu selalu terang seperti kartu asli: warna terterang atau
		// latar, mana yang lebih terang, lalu lightness-nya diangkat ke
		// minimum 0.86. Di varian gelap warna palet tercermin jadi nada
		// tengah semua, jadi tanpa angkatan ini muka ikut keruh dan
		// lambang tidak punya bidang terang untuk berdiri.
		const faceSource =
			luminance(background) > luminance(sorted[COLORS - 1]) ? background : sorted[COLORS - 1];
		const faceLab = hexToOklab(faceSource.slice(1));
		if (faceLab.L < 0.86) faceLab.L = 0.86;
		const face = labHex(faceLab);
		// Tinta (sekop/keriting) dan merah (hati/wajik) digelapkan menjauhi
		// muka sampai kontrasnya cukup, lalu dipisahkan satu sama lain:
		// jarak warna minimum dan tinta selalu lebih gelap, supaya dua
		// kelompok lambang terbaca sebagai hitam vs merah di palet apa pun,
		// termasuk palet satu rumpun warna. Pemisahan menggelapkan tinta;
		// bila merahnya jauh lebih gelap dari kebutuhan, merah diterangkan
		// lebih dulu supaya tinta tidak hancur jadi hitam pekat.
		const redLab = darkenAway(sorted[1], face, 3.1);
		const inkLab = darkenAway(sorted[0], face, 3.1);
		while (deltaEOK(gamutMap(inkLab), gamutMap(redLab)) < 0.16 || inkLab.L > redLab.L - 0.07) {
			if (contrastRatio(labHex(redLab), face) > 4.2) redLab.L += 0.01;
			else if (inkLab.L > 0.2) inkLab.L -= 0.01;
			else if (contrastRatio(labHex({ ...redLab, L: redLab.L + 0.01 }), face) >= 3.1)
				redLab.L += 0.01;
			else if (inkLab.L > 0.04) inkLab.L -= 0.01;
			else break;
		}
		const ink = labHex(inkLab);
		const red = labHex(redLab);
		// Bingkai dalam dan punggung kartu memakai guard yang sama dengan
		// target lebih rendah: aksen pucat tidak hilang di muka terang, dan
		// wajik warna muka di punggung tetap terlihat di atas isiannya.
		const frameColors = sorted.map((c) => labHex(darkenAway(c, face, 1.9)));
		const backColors = sorted.map((c) =>
			labHex(darkenAway(c === faceSource ? sorted[2] : c, face, 2))
		);

		// Jarak antar kartu mengikuti sisi terpendek kanvas, jadi kartu
		// berukuran sama wajar di ponsel tegak maupun desktop lebar;
		// density mengatur berapa kartu melintasi sisi pendek itu.
		let pitch = Math.min(width, height) / density;
		let cols = Math.max(2, Math.round(width / pitch));
		let rows = Math.max(1, Math.round(height / (pitch * 0.98)));
		// Kanvas sangat memanjang: besarkan kartu sampai jumlahnya muat,
		// bukan menumpuk ribuan elemen kecil. Diulang karena pembulatan
		// kolom/baris bisa menyisakan kelebihan sesudah sekali tumbuh.
		while (cols * rows > MAX_CARDS) {
			const grow = Math.max(1.05, Math.sqrt((cols * rows) / MAX_CARDS));
			pitch *= grow;
			cols = Math.max(2, Math.round(width / pitch));
			rows = Math.max(1, Math.round(height / (pitch * 0.98)));
		}
		// Pitch aktual membagi kanvas rata, jadi kisi memenuhi bingkai.
		const pitchX = width / cols;
		const pitchY = height / rows;
		// Size dibatasi supaya kotak pembatas kartu miring tidak jauh
		// melewati sel kisinya: di size besar tetangga menumpuk menutupi
		// pip dan indeks sudut kartu di bawahnya. Kelonggaran 10% menjaga
		// rasa kartu yang baru dibagikan (sudut boleh bersinggungan),
		// pip tengah dan indeks tetap terbuka.
		const tiltMax = (angle * 1.2 * Math.PI) / 180;
		const boundW = 0.6 * Math.cos(tiltMax) + 0.84 * Math.sin(tiltMax);
		const boundH = 0.84 * Math.cos(tiltMax) + 0.6 * Math.sin(tiltMax);
		const sizeCap = Math.min((pitchX * 1.1) / (pitch * boundW), (pitchY * 1.1) / (pitch * boundH));
		const cardW = pitch * 0.6 * Math.min(size, sizeCap);
		const cardH = cardW * 1.4;
		const radius = cardW * 0.09;
		const strokeW = clamp(cardW * 0.035, 1, 3);
		const frameInset = cardW * 0.07;

		let out = el('rect', { width, height, fill: background });

		let index = 0;
		for (let r = 0; r < rows; r++) {
			for (let c = 0; c < cols; c++, index++) {
				// Kisi berjenjang: baris berselang bergeser berlawanan arah,
				// ditambah jitter kecil seed — tersebar, tidak berantakan.
				const stagger = (r % 2 === 0 ? -1 : 1) * pitchX * 0.16;
				const cx = (c + 0.5) * pitchX + stagger + (rng() - 0.5) * pitchX * 0.08;
				const cy = (r + 0.5) * pitchY + (rng() - 0.5) * pitchY * 0.06;
				// Kemiringan bergantian arah seperti papan catur; angle 0
				// berarti semua kartu tegak lurus.
				const dir = (c + r) % 2 === 0 ? 1 : -1;
				const tilt = dir * angle * (0.75 + rng() * 0.45);
				const transform = `rotate(${num(tilt)} ${num(cx)} ${num(cy)})`;
				const x = cx - cardW / 2;
				const y = cy - cardH / 2;
				const accentIndex = (index + colorOffset) % COLORS;
				const isBack = (index + backOffset) % 4 === 3;

				out += el('rect', {
					x: x + cardW * 0.07,
					y: y + cardW * 0.09,
					width: cardW,
					height: cardH,
					rx: radius,
					fill: '#000000',
					'fill-opacity': 0.14,
					transform
				});

				if (isBack) {
					// Punggung kartu: isian warna aksen (bila aksennya warna
					// muka, pakai warna tengah supaya tidak tenggelam),
					// bingkai dan wajik bersarang warna muka.
					const backFill = backColors[accentIndex];
					out += el('rect', {
						x,
						y,
						width: cardW,
						height: cardH,
						rx: radius,
						fill: backFill,
						stroke: ink,
						'stroke-width': strokeW,
						'stroke-opacity': 0.55,
						transform
					});
					out += el('rect', {
						x: x + frameInset,
						y: y + frameInset,
						width: cardW - frameInset * 2,
						height: cardH - frameInset * 2,
						rx: radius * 0.7,
						fill: 'none',
						stroke: face,
						'stroke-width': clamp(cardW * 0.03, 1, 2.5),
						transform
					});
					const dw = cardW * 0.3;
					const dh = cardH * 0.3;
					const diamond = (fx: number, fy: number) =>
						`M${num(cx)},${num(cy - dh * fy)}L${num(cx + dw * fx)},${num(cy)}` +
						`L${num(cx)},${num(cy + dh * fy)}L${num(cx - dw * fx)},${num(cy)}Z`;
					out += el('path', {
						d: diamond(1, 1) + diamond(0.62, 0.62),
						fill: 'none',
						stroke: face,
						'stroke-width': clamp(cardW * 0.03, 1, 2.5),
						transform
					});
					out += el('path', { d: diamond(0.3, 0.3), fill: face, transform });
					continue;
				}

				const suit = ((index + r + suitOffset) % 4) as Suit;
				const suitColor = suit === 0 || suit === 2 ? ink : red;
				out += el('rect', {
					x,
					y,
					width: cardW,
					height: cardH,
					rx: radius,
					fill: face,
					stroke: ink,
					'stroke-width': strokeW,
					'stroke-opacity': 0.6,
					transform
				});
				out += el('rect', {
					x: x + frameInset,
					y: y + frameInset,
					width: cardW - frameInset * 2,
					height: cardH - frameInset * 2,
					rx: radius * 0.7,
					fill: 'none',
					stroke: frameColors[accentIndex],
					'stroke-width': clamp(cardW * 0.03, 1, 2.5),
					transform
				});
				// Pip tengah: as lebih sering muncul supaya suit besar tetap
				// jadi ciri utama; sisanya susunan kartu angka.
				const layout = rng() < 0.45 ? PIP_LAYOUTS[0] : PIP_LAYOUTS[1 + Math.floor(rng() * 3)];
				const pipS = layout.length === 1 ? cardW * 0.3 : cardW * 0.115;
				let pips = '';
				for (const [px, py] of layout) {
					pips += suitPath(suit, cx + px * cardW, cy + py * cardH, pipS);
				}
				out += el('path', { d: pips, fill: suitColor, transform });
				// Suit sudut kiri-atas dan kanan-bawah terbalik, seperti
				// indeks sudut kartu asli.
				const cornerS = cardW * 0.1;
				const cornerX = x + cardW * 0.17;
				const cornerY = y + cardH * 0.11;
				out += el('path', {
					d: suitPath(suit, cornerX, cornerY, cornerS),
					fill: suitColor,
					transform
				});
				const cornerX2 = x + cardW * 0.83;
				const cornerY2 = y + cardH * 0.89;
				out += el('path', {
					d: suitPath(suit, cornerX2, cornerY2, cornerS),
					fill: suitColor,
					transform: `${transform} rotate(180 ${num(cornerX2)} ${num(cornerY2)})`
				});
			}
		}
		return out;
	}
};

export default playingCards;
