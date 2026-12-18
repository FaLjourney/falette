import { hashSeed } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 5, max: 16, step: 1, default: 10 };
const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1.6, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };

const COLORS = 5;

/**
 * Subpath delapan kelopak runcing mengelilingi titik asal, jari-jari
 * ujung kelopak 1 satuan: bentuk bunga truntum yang juga terbaca
 * sebagai bintang kecil. `scale` mengecilkan seluruh cincin kelopak
 * untuk garis dalam ala canting ganda.
 */
function petalsPath(scale: number): string {
	let d = '';
	for (let petal = 0; petal < 8; petal++) {
		const rad = (petal * Math.PI) / 4;
		const ux = Math.cos(rad);
		const uy = Math.sin(rad);
		// Vektor tegak lurus arah kelopak untuk lebar kelopaknya.
		const vx = -uy;
		const vy = ux;
		const base = 0.14 * scale;
		const tip = scale;
		const ctrlR = 0.52 * scale;
		const ctrlW = 0.25 * scale;
		d +=
			`M${num(ux * base)} ${num(uy * base)} ` +
			`Q${num(ux * ctrlR + vx * ctrlW)} ${num(uy * ctrlR + vy * ctrlW)} ` +
			`${num(ux * tip)} ${num(uy * tip)} ` +
			`Q${num(ux * ctrlR - vx * ctrlW)} ${num(uy * ctrlR - vy * ctrlW)} ` +
			`${num(ux * base)} ${num(uy * base)} Z`;
	}
	return d;
}

/** Subpath lingkaran kecil untuk titik isen-isen di sela bunga. */
function dotPath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)} ${num(cy)} a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0 ` +
		`a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0 Z`
	);
}

/**
 * Batik truntum Solo: bunga kecil delapan kelopak bertabur rapat dan
 * merata seperti bintang di langit malam, tanpa motif besar — hanya
 * taburan bunga seukuran, kuncup yang lebih kecil, dan titik isen-isen
 * mengisi celahnya. Posisi bergetar dari kisi halus supaya sebarannya
 * merata tanpa terlihat berbaris; `spread` mengatur kuat getarannya.
 */
const batikTruntum: PatternModule = {
	id: 'batik-truntum',
	name: 'Batik Truntum',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Bunga lebih jarang dan lebih besar di thumbnail supaya delapan
	// kelopaknya tetap terbaca kecil, bukan melebur jadi tekstur.
	thumbParams: { density: 6, size: 1.15, spread: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		// Sel dari sisi terpendek supaya bunga sama kecilnya di ponsel
		// maupun desktop, dan dibatasi luas kanvas supaya jumlah bunga
		// (satu elemen <use> per bunga) tetap jauh di bawah 3000 pada
		// ukuran dan density ekstrem.
		const cell = Math.max(Math.min(width, height) / density, Math.sqrt((width * height) / 850));
		const cols = Math.ceil(width / cell) + 1;
		const rows = Math.ceil(height / cell) + 1;
		const startX = (width - (cols - 1) * cell) / 2;
		const startY = (height - (rows - 1) * cell) / 2;
		const radius = cell * 0.29 * size;

		// Seed: rotasi peran warna. Tiga warna pertama jadi warna kelopak
		// bergantian antar-bunga, keempat garis canting dan titik isen,
		// kelima pusat bunga dan garis kelopak dalam.
		const offset = Math.floor(rng() * COLORS);
		const petalColors = [0, 1, 2].map((i) => colors[(offset + i) % COLORS]);
		const line = colors[(offset + 3) % COLORS];
		const center = colors[(offset + 4) % COLORS];

		// Satu bunga didefinisikan sekali di defs dalam tiga varian warna
		// kelopak pada jari-jari 1 satuan, lalu tiap bunga cukup satu
		// <use> bertransformasi. ID di-hash dari isi defs-nya sendiri
		// supaya SVG sehalaman (thumbnail terang/gelap) tidak saling
		// meminjam definisi yang berbeda.
		const outer = petalsPath(1);
		const inner = petalsPath(0.58);
		const idBase = `batik-truntum-${hashSeed([...petalColors, line, center].join('')).toString(
			36
		)}`;
		let defs = '';
		for (let variant = 0; variant < 3; variant++) {
			defs += el(
				'g',
				{ id: `${idBase}-${variant}` },
				el('path', {
					d: outer,
					fill: petalColors[variant],
					stroke: line,
					'stroke-width': 0.055,
					'stroke-linejoin': 'round'
				}) +
					el('path', {
						d: inner,
						fill: 'none',
						stroke: center,
						'stroke-width': 0.045,
						'stroke-linejoin': 'round'
					}) +
					el('circle', {
						cx: 0,
						cy: 0,
						r: 0.17,
						fill: center,
						stroke: line,
						'stroke-width': 0.05
					}) +
					el('circle', { cx: 0, cy: 0, r: 0.06, fill: line })
			);
		}

		// Titik isen-isen ditabur lebih dulu; yang jatuh di bawah kelopak
		// tertutup bunga, sisanya mengisi celah seperti isen batik tulis.
		let dotsLine = '';
		let dotsCenter = '';
		for (let i = 0; i < cols * rows * 2; i++) {
			const x = Math.round(rng() * width);
			const y = Math.round(rng() * height);
			const r = Math.max(0.7, cell * (0.016 + rng() * 0.014));
			if (rng() < 0.7) dotsLine += dotPath(x, y, r);
			else dotsCenter += dotPath(x, y, r);
		}

		let flowers = '';
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Baris bergeser setengah sel bergantian, lalu posisi
				// bergetar sejauh `spread`: 0 = taburan teratur rapi,
				// 1 = taburan bebas seperti bintang, tetap merata karena
				// tiap bunga berangkat dari selnya sendiri.
				const stagger = row % 2 === 0 ? 0 : cell / 2;
				const cx = startX + col * cell + stagger + (rng() - 0.5) * cell * 0.68 * spread;
				const cy = startY + row * cell + (rng() - 0.5) * cell * 0.68 * spread;
				const rotation = (rng() - 0.5) * 45 * (0.25 + 0.75 * spread);
				// Sebagian bunga jadi kuncup kecil supaya taburannya punya
				// bintang terang dan redup, bukan cap yang seragam.
				const bud = rng() < 0.16;
				const scale = radius * (bud ? 0.52 : 0.85 + rng() * 0.3);
				const pick = rng();
				const variant = bud ? 2 : pick < 0.55 ? 0 : pick < 0.85 ? 1 : 2;
				flowers += el('use', {
					href: `#${idBase}-${variant}`,
					transform:
						`translate(${num(cx)} ${num(cy)}) rotate(${num(rotation)}) ` + `scale(${num(scale)})`
				});
			}
		}

		let out = el('rect', { width, height, fill: background });
		out += el('defs', {}, defs);
		out += el('path', { d: dotsLine, fill: line, opacity: 0.75 });
		out += el('path', { d: dotsCenter, fill: center, opacity: 0.8 });
		out += flowers;
		return out;
	}
};

export default batikTruntum;
