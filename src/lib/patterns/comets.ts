import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.4, max: 2.2, step: 0.1, default: 1 };
const ANGLE: NumberParamDef = { type: 'number', min: 15, max: 65, step: 1, default: 35 };

const COLORS = 5;
/** Ruas per ekor: cukup banyak supaya pudarnya halus, tetap jauh di bawah batas elemen. */
const SEGMENTS = 22;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Comet {
	x: number;
	y: number;
	length: number;
	headR: number;
	/** Arah gerak kepala; ekor membentang ke arah sebaliknya. */
	dx: number;
	dy: number;
	color: string;
	brightness: number;
}

/** Comets streaking diagonally with long fading tails over a thin starfield. */
const comets: PatternModule = {
	id: 'comets',
	name: 'Comets',
	category: 'sky-weather',
	params: { density: DENSITY, thickness: THICKNESS, angle: ANGLE },
	// Komet lebih sedikit dan lebih tebal di thumbnail supaya ekornya terbaca kecil.
	thumbParams: { density: 5, thickness: 1.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const angle = Number(params.angle);
		const unit = Math.min(width, height);
		// Seed: rotasi palet, digambar sebelum komet supaya bintang latar
		// tidak ikut bergeser saat parameter komet diubah.
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });

		// Bintang latar tipis: jumlah mengikuti luas relatif sisi terpendek,
		// dibatasi supaya elemen tetap jauh di bawah 3000 pada density maksimum.
		const area = Math.min(3, (width * height) / (unit * unit));
		const starCount = Math.round(80 * area);
		for (let i = 0; i < starCount; i++) {
			const bright = rng() < 0.06;
			const r = unit * (0.0011 + rng() * rng() * 0.0024) * (bright ? 1.8 : 1);
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r,
				fill: colors[(i + colorOffset) % COLORS],
				opacity: bright ? 0.9 : lerp(0.22, 0.7, rng())
			});
		}

		// Kepala komet tersebar di kisi bergetar supaya tidak menggumpal;
		// semua melintas searah (hujan meteor) dengan goyangan sudut kecil dari seed.
		const cols = Math.max(1, Math.ceil(Math.sqrt((density * width) / height)));
		const rows = Math.ceil(density / cols);
		const cellW = width / cols;
		const cellH = height / rows;
		const shower: Comet[] = [];
		for (let i = 0; i < density; i++) {
			const col = i % cols;
			const row = Math.floor(i / cols);
			const sizeT = rng();
			const theta = ((angle + lerp(-2.5, 2.5, rng())) * Math.PI) / 180;
			shower.push({
				x: (col + lerp(0.08, 0.92, rng())) * cellW,
				y: (row + lerp(0.08, 0.92, rng())) * cellH,
				length: unit * lerp(0.5, 0.95, rng()) * lerp(0.85, 1.15, sizeT),
				headR: unit * lerp(0.005, 0.01, sizeT) * thickness,
				dx: Math.cos(theta),
				dy: Math.sin(theta),
				color: colors[(i + colorOffset) % COLORS],
				brightness: lerp(0.75, 1, rng())
			});
		}
		// Komet kecil digambar dulu supaya yang besar tetap di depan.
		shower.sort((a, b) => a.headR - b.headR);

		for (const comet of shower) {
			// Vektor tegak lurus arah gerak, untuk lebar ekor.
			const px = -comet.dy;
			const py = comet.dx;
			// Dua lapis ekor: glow lebar sangat transparan, lalu inti yang
			// lebih sempit. Tiap ruas meruncing dan memudar ke ujung ekor.
			for (const layer of [
				{ widthScale: 2.4, opacityScale: 0.16 },
				{ widthScale: 1, opacityScale: 0.5 }
			]) {
				for (let seg = 0; seg < SEGMENTS; seg++) {
					const t0 = seg / SEGMENTS;
					const t1 = (seg + 1) / SEGMENTS;
					const half0 = comet.headR * 1.1 * layer.widthScale * (1 - t0) ** 0.85;
					const half1 = comet.headR * 1.1 * layer.widthScale * (1 - t1) ** 0.85;
					const cx0 = comet.x - comet.dx * comet.length * t0;
					const cy0 = comet.y - comet.dy * comet.length * t0;
					const cx1 = comet.x - comet.dx * comet.length * t1;
					const cy1 = comet.y - comet.dy * comet.length * t1;
					const points = [
						[cx0 + px * half0, cy0 + py * half0],
						[cx1 + px * half1, cy1 + py * half1],
						[cx1 - px * half1, cy1 - py * half1],
						[cx0 - px * half0, cy0 - py * half0]
					]
						.map(([x, y]) => `${num(x)},${num(y)}`)
						.join(' ');
					out += el('polygon', {
						points,
						fill: comet.color,
						opacity: comet.brightness * layer.opacityScale * (1 - (t0 + t1) / 2) ** 1.5
					});
				}
			}
			// Kepala: halo berlapis di sekeliling inti terang, tanpa filter.
			out += el('circle', {
				cx: comet.x,
				cy: comet.y,
				r: comet.headR * 2.8,
				fill: comet.color,
				opacity: comet.brightness * 0.14
			});
			out += el('circle', {
				cx: comet.x,
				cy: comet.y,
				r: comet.headR * 1.7,
				fill: comet.color,
				opacity: comet.brightness * 0.28
			});
			out += el('circle', {
				cx: comet.x,
				cy: comet.y,
				r: comet.headR,
				fill: comet.color,
				opacity: 0.95
			});
		}
		return out;
	}
};

export default comets;
