import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 4;
/** Pith dan dinding antarjuring: putih krem, bukan warna palet. */
const PITH = '#fff6e6';
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Pt {
	x: number;
	y: number;
}

interface Slice {
	cx: number;
	cy: number;
	radius: number;
	squash: number;
	rotation: number;
	flesh: string;
	rind: string;
}

/** Kurva mulus Catmull-Rom tertutup lewat titik-titik garis luar irisan. */
function smoothClosed(pts: Pt[]): string {
	const n = pts.length;
	let d = `M${num(pts[0].x)} ${num(pts[0].y)}`;
	for (let i = 0; i < n; i++) {
		const p0 = pts[(i - 1 + n) % n];
		const p1 = pts[i];
		const p2 = pts[(i + 1) % n];
		const p3 = pts[(i + 2) % n];
		const c1x = p1.x + (p2.x - p0.x) / 6;
		const c1y = p1.y + (p2.y - p0.y) / 6;
		const c2x = p2.x - (p3.x - p1.x) / 6;
		const c2y = p2.y - (p3.y - p1.y) / 6;
		d += `C${num(c1x)} ${num(c1y)} ${num(c2x)} ${num(c2y)} ${num(p2.x)} ${num(p2.y)}`;
	}
	return `${d}Z`;
}

/**
 * Irisan jeruk dan lemon dilihat dari atas, saling tumpang tindih dan
 * terpotong tepi kanvas: kulit berwarna di luar, cincin pith putih,
 * lalu juring-juring daging yang lebarnya tak sama, sisinya sedikit
 * melengkung, dan dipisahkan dinding putih tipis. Pusat juring
 * bergeser dari pusat irisan dan garis luarnya bergelombang halus,
 * jadi terbaca buah yang diiris, bukan roda atau kaca patri.
 */
const citrusSlices: PatternModule = {
	id: 'citrus-slices',
	name: 'Citrus Slices',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Irisan lebih sedikit dan lebih besar di thumbnail supaya juring
	// dan dinding putihnya terbaca pada ukuran pemilih pola.
	thumbParams: { density: 5, size: 1.15, spread: 0.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);

		// Irisan disebar pada kisi yang menutupi kanvas; baris terakhir
		// yang tak penuh dipusatkan. `spread` mengacak posisi, ukuran,
		// dan kegepengannya menjauhi kisi yang rapi.
		const cols = Math.max(1, Math.round(Math.sqrt(density * (width / height))));
		const rows = Math.ceil(density / cols);
		const rowCounts = Array.from({ length: rows }, (_, row) => {
			const base = Math.floor(density / rows);
			return base + (row < density % rows ? 1 : 0);
		});
		const cellW = width / Math.max(...rowCounts);
		const cellH = height / rows;
		const baseRadius = Math.min(Math.sqrt(cellW * cellH) * 0.54 * size, unit * 0.55);
		const jitter = 0.03 + spread * 0.32;

		const slices: Slice[] = [];
		let index = 0;
		for (let row = 0; row < rows; row++) {
			const count = rowCounts[row];
			for (let col = 0; col < count; col++, index++) {
				// Dua irisan pertama selalu dua jenis buah yang berbeda,
				// supaya keempat warna palet muncul di semua kepadatan.
				const lemon = index === 1 || (index > 1 && rng() < 0.45);
				slices.push({
					cx:
						((col + 0.5 + (Math.max(...rowCounts) - count) / 2) / Math.max(...rowCounts)) * width +
						(rng() * 2 - 1) * jitter * cellW,
					cy: ((row + 0.5) / rows) * height + (rng() * 2 - 1) * jitter * cellH,
					radius: baseRadius * lerp(lerp(0.95, 0.76, spread), lerp(1.05, 1.24, spread), rng()),
					squash: lerp(lerp(0.97, 0.9, spread), 1, rng()),
					rotation: rng() * 360,
					flesh: lemon ? colors[1] : colors[0],
					rind: lemon ? colors[3] : colors[2]
				});
			}
		}
		// Irisan terbesar digambar dulu, jadi yang kecil menimpa di depan.
		slices.sort((a, b) => b.radius - a.radius);

		let out = el('rect', { width, height, fill: background });

		// Tetesan sari kecil di sela irisan; makin tersebar, makin banyak.
		const droplets = Math.round(2 + spread * 12);
		for (let i = 0; i < droplets; i++) {
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: Math.max(1.2, unit * lerp(0.004, 0.01, rng()) * (0.7 + size * 0.3)),
				fill: colors[Math.floor(rng() * COLORS)],
				'fill-opacity': 0.45
			});
		}

		for (const slice of slices) {
			const R = slice.radius;
			const squash = slice.squash;
			const polar = (angle: number, r: number, ox = 0, oy = 0): Pt => ({
				x: ox + Math.cos(angle) * r,
				y: oy + Math.sin(angle) * r * squash
			});

			// Garis luar bergelombang dua frekuensi rendah: kulit buah
			// sungguhan tak pernah lingkaran sempurna.
			const phaseA = rng() * Math.PI * 2;
			const phaseB = rng() * Math.PI * 2;
			const ampA = 0.012 + rng() * 0.014;
			const ampB = 0.008 + rng() * 0.012;
			const outline = (scale: number): string => {
				const pts: Pt[] = [];
				const steps = 16;
				for (let i = 0; i < steps; i++) {
					const angle = (i / steps) * Math.PI * 2;
					const wobble =
						1 + ampA * Math.sin(angle * 2 + phaseA) + ampB * Math.sin(angle * 3 + phaseB);
					pts.push(polar(angle, R * scale * wobble));
				}
				return smoothClosed(pts);
			};

			// Kulit, lalu cincin pith putih di dalamnya.
			let body = '';
			body += el('path', { d: outline(1), fill: slice.rind });
			body += el('path', { d: outline(0.905), fill: PITH });

			// Pori-pori kecil pada kulit.
			let pores = '';
			for (let i = 0; i < 14; i++) {
				const angle = rng() * Math.PI * 2;
				const from = polar(angle, R * 0.943);
				const to = polar(angle, R * 0.963);
				pores += `M${num(from.x)} ${num(from.y)}L${num(to.x)} ${num(to.y)}`;
			}
			body += el('path', {
				d: pores,
				fill: 'none',
				stroke: PITH,
				'stroke-width': Math.max(1, R * 0.011),
				'stroke-linecap': 'round',
				'stroke-opacity': 0.2
			});

			// Juring daging: jumlah dan lebar tak beraturan, pusatnya
			// bergeser sedikit, dinding putih tipis di antaranya adalah
			// pith yang menyembul lewat celah sudut antarjuring.
			const segmentCount = 8 + Math.floor(rng() * 4);
			const weights = Array.from({ length: segmentCount }, () => 0.78 + rng() * 0.5);
			const totalWeight = weights.reduce((sum, w) => sum + w, 0);
			const gap = 0.058;
			const coreX = (rng() * 2 - 1) * R * 0.025;
			const coreY = (rng() * 2 - 1) * R * 0.025 * squash;
			let angle = rng() * Math.PI * 2;
			let vesicles = '';
			let vesicleShade = '';
			for (let s = 0; s < segmentCount; s++) {
				const span = (weights[s] / totalWeight) * Math.PI * 2;
				const a0 = angle + gap / 2;
				const a1 = angle + span - gap / 2;
				angle += span;
				const rIn = R * (0.09 + rng() * 0.05);
				const rOut = R * (0.825 + rng() * 0.025);
				const in0 = polar(a0, rIn, coreX, coreY);
				const in1 = polar(a1, rIn, coreX, coreY);
				const out0 = polar(a0, rOut, coreX, coreY);
				const out1 = polar(a1, rOut, coreX, coreY);
				// Sisi juring melengkung halus, bukan jari-jari lurus roda.
				const bow0 = (rng() * 2 - 1) * 0.03;
				const bow1 = (rng() * 2 - 1) * 0.03;
				const side0 = polar(a0 + bow0, (rIn + rOut) / 2, coreX, coreY);
				const side1 = polar(a1 + bow1, (rIn + rOut) / 2, coreX, coreY);
				const coreMid = polar((a0 + a1) / 2, rIn * 0.55, coreX, coreY);
				body += el('path', {
					d:
						`M${num(in0.x)} ${num(in0.y)}` +
						`Q${num(side0.x)} ${num(side0.y)} ${num(out0.x)} ${num(out0.y)}` +
						`A${num(rOut)} ${num(rOut * squash)} 0 0 1 ${num(out1.x)} ${num(out1.y)}` +
						`Q${num(side1.x)} ${num(side1.y)} ${num(in1.x)} ${num(in1.y)}` +
						`Q${num(coreMid.x)} ${num(coreMid.y)} ${num(in0.x)} ${num(in0.y)}Z`,
					fill: slice.flesh,
					'fill-opacity': 0.86 + rng() * 0.14
				});

				// Kantong sari: goresan radial pendek terang dan gelap di
				// dalam juring, arahnya menyimpang sedikit dari jari-jari.
				for (let v = 0; v < 4; v++) {
					const va = lerp(a0, a1, 0.18 + rng() * 0.64);
					const rStart = lerp(rIn + R * 0.08, rOut * 0.5, rng());
					const rEnd = Math.min(rOut * 0.92, rStart + R * lerp(0.1, 0.2, rng()));
					const from = polar(va, rStart, coreX, coreY);
					const to = polar(va + (rng() * 2 - 1) * 0.04, rEnd, coreX, coreY);
					vesicles += `M${num(from.x)} ${num(from.y)}L${num(to.x)} ${num(to.y)}`;
				}
				for (let v = 0; v < 2; v++) {
					const va = lerp(a0, a1, 0.25 + rng() * 0.5);
					const rStart = lerp(rIn + R * 0.12, rOut * 0.55, rng());
					const rEnd = Math.min(rOut * 0.9, rStart + R * lerp(0.08, 0.16, rng()));
					const from = polar(va, rStart, coreX, coreY);
					const to = polar(va + (rng() * 2 - 1) * 0.04, rEnd, coreX, coreY);
					vesicleShade += `M${num(from.x)} ${num(from.y)}L${num(to.x)} ${num(to.y)}`;
				}
			}
			body += el('path', {
				d: vesicles,
				fill: 'none',
				stroke: PITH,
				'stroke-width': Math.max(1, R * 0.013),
				'stroke-linecap': 'round',
				'stroke-opacity': 0.32
			});
			body += el('path', {
				d: vesicleShade,
				fill: 'none',
				stroke: slice.rind,
				'stroke-width': Math.max(1, R * 0.011),
				'stroke-linecap': 'round',
				'stroke-opacity': 0.16
			});

			// Biji krem sesekali, menempel di dalam daging.
			if (rng() < 0.45) {
				const seeds = 1 + Math.floor(rng() * 2);
				for (let i = 0; i < seeds; i++) {
					const seedAngle = rng() * Math.PI * 2;
					const pos = polar(seedAngle, R * lerp(0.4, 0.62, rng()), coreX, coreY);
					body += el('ellipse', {
						cx: pos.x,
						cy: pos.y,
						rx: R * 0.028,
						ry: R * 0.05,
						transform: `rotate(${num((seedAngle * 180) / Math.PI + 90)} ${num(pos.x)} ${num(pos.y)})`,
						fill: PITH,
						stroke: slice.rind,
						'stroke-width': Math.max(0.8, R * 0.008),
						'stroke-opacity': 0.35
					});
				}
			}

			// Inti pith kecil di pusat juring.
			body += el('circle', {
				cx: coreX,
				cy: coreY,
				r: Math.max(1.2, R * 0.028),
				fill: slice.rind,
				'fill-opacity': 0.55
			});

			out += el(
				'g',
				{
					transform:
						`translate(${num(slice.cx)} ${num(slice.cy)}) ` + `rotate(${num(slice.rotation)})`
				},
				body
			);
		}
		return out;
	}
};

export default citrusSlices;
