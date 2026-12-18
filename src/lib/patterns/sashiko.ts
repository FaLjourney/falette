import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.03,
	max: 0.14,
	step: 0.01,
	default: 0.07
};
const CURVE: NumberParamDef = { type: 'number', min: 0.55, max: 1.25, step: 0.05, default: 0.9 };

const COLORS = 5;
// Cincin konsentris tiap kipas seigaiha, dari terluar ke terdalam.
const RINGS = [1, 0.7, 0.4];
const RING_OPACITY = [1, 0.8, 0.6];
// Batas elemen: rasio ekstrem (mis. 320×7680) memperbesar kipas,
// bukan menambah jumlahnya tanpa henti.
const MAX_ELEMENTS = 2600;

/** Dashed running stitches forming seigaiha wave fans, with occasional asanoha stars. */
const sashiko: PatternModule = {
	id: 'sashiko',
	name: 'Sashiko',
	category: 'tiles-textiles',
	params: { density: DENSITY, thickness: THICKNESS, curve: CURVE },
	// Kipas besar dan benang tebal di thumbnail supaya jahitannya terbaca.
	thumbParams: { density: 4, thickness: 0.09 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const thickness = Number(params.thickness);
		const curve = Number(params.curve);
		let diameter = width / Number(params.density);
		// Perkirakan jumlah elemen (3 cincin + bintang sesekali per kipas);
		// perbesar kipas sampai muat, ulangi karena kolom tepi tidak ikut menyusut.
		for (let i = 0; i < 8; i++) {
			const r = diameter / 2;
			const pitch = r * curve * 0.75;
			const cols = Math.ceil(width / diameter) + 2;
			const rows = Math.ceil((height + r * curve) / pitch) + 1;
			const estimated = cols * rows * (RINGS.length + 0.4);
			if (estimated <= MAX_ELEMENTS) break;
			diameter *= Math.sqrt(estimated / MAX_ELEMENTS) * 1.02;
		}
		const r = diameter / 2;
		const ry = r * curve;
		const pitch = ry * 0.75;
		const thread = Math.max(1, r * thickness);
		// Jahitan jelujur: panjang tusukan tetap di semua cincin, seperti benang asli.
		const stitch = `${num(r * 0.22)} ${num(r * 0.14)}`;
		const starStitch = `${num(r * 0.09)} ${num(r * 0.07)}`;

		// Seed: urutan warna baris dan fase grid di atas kain.
		const colorOffset = Math.floor(rng() * COLORS);
		const phaseX = rng() * diameter;
		const phaseY = rng() * pitch;

		// Setengah lebar benang untuk uji luar kanvas; +0,01 menutup
		// pembulatan num() pada koordinat dan lebar garis.
		const pad = thread / 2 + 0.01;
		const starPad = thread * 0.4 + 0.01;

		let out = el('rect', { width, height, fill: background });
		let row = 0;
		for (let cy = -pitch + phaseY; cy - ry < height; cy += pitch, row++) {
			const color = colors[(row + colorOffset) % COLORS];
			const starColor = colors[(row + colorOffset + 2) % COLORS];
			// Seed: awal tusukan tiap baris bergeser, seperti sulaman tangan.
			const dashOffset = rng() * r * 0.36;
			const rowOffset = (row % 2) * r;
			// Semua kipas sebaris berbagi warna dan tusukan, jadi busur
			// secincin digabung jadi satu path multi-subpath; pola dash
			// mulai ulang di tiap subpath, tampilannya sama seperti path
			// terpisah. Bintang sebaris digabung dengan cara yang sama.
			const rings: string[][] = RINGS.map(() => []);
			const stars: string[] = [];
			for (let cx = -diameter + phaseX + rowOffset; cx - r < width; cx += diameter) {
				// Seed: goyangan kecil tiap kipas dan bintang asanoha sesekali.
				// Urutan rng tidak berubah walau kipasnya di luar kanvas.
				const fy = cy + (rng() - 0.5) * ry * 0.03;
				const hasStar = rng() < 0.35;
				for (let ring = 0; ring < RINGS.length; ring++) {
					const rx = r * RINGS[ring];
					const ryr = ry * RINGS[ring];
					// Busur setengah elips atas: kotak x [cx-rx, cx+rx],
					// y [fy-ryr, fy]. Buang yang sepenuhnya di luar kanvas.
					if (
						cx + rx + pad <= 0 ||
						cx - rx - pad >= width ||
						fy + pad <= 0 ||
						fy - ryr - pad >= height
					)
						continue;
					rings[ring].push(
						`M${num(cx - rx)} ${num(fy)} ` +
							`A${num(rx)} ${num(ryr)} 0 0 1 ${num(cx + rx)} ${num(fy)}`
					);
				}
				if (hasStar) {
					// Bintang asanoha: enam jari-jari dan segi enam di tengah kipas.
					const sx = cx;
					const sy = fy - ry * 0.34;
					const s = r * 0.15;
					// Kotak titik bintang: x selebar cos(30°)·s, y setinggi s.
					const sxExtent = s * Math.cos(Math.PI / 6);
					if (
						sx + sxExtent + starPad <= 0 ||
						sx - sxExtent - starPad >= width ||
						sy + s + starPad <= 0 ||
						sy - s - starPad >= height
					)
						continue;
					const points = Array.from({ length: 6 }, (_, k) => {
						const angle = -Math.PI / 2 + (k * Math.PI) / 3;
						return [sx + Math.cos(angle) * s, sy + Math.sin(angle) * s] as const;
					});
					// Jari-jari subpath sendiri-sendiri, jadi yang sepenuhnya
					// di luar kanvas bisa dibuang satu per satu; segi enam
					// tetap satu subpath supaya tusukannya mengalir sama.
					const spokes = points
						.filter(
							([px, py]) =>
								Math.max(sx, px) + starPad > 0 &&
								Math.min(sx, px) - starPad < width &&
								Math.max(sy, py) + starPad > 0 &&
								Math.min(sy, py) - starPad < height
						)
						.map(([px, py]) => `M${num(sx)} ${num(sy)} L${num(px)} ${num(py)}`);
					const hexagon =
						points.map(([px, py], k) => `${k === 0 ? 'M' : 'L'}${num(px)} ${num(py)}`).join(' ') +
						' Z';
					stars.push([...spokes, hexagon].join(' '));
				}
			}
			// Atribut bersama sebaris ditaruh di <g> dan diwarisi path di
			// dalamnya; cincin hanya menambah opasitas, bintang menimpa
			// warna, lebar, dan tusukannya sendiri.
			let children = '';
			rings.forEach((arcs, ring) => {
				if (!arcs.length) return;
				children += el('path', {
					d: arcs.join(' '),
					...(RING_OPACITY[ring] < 1 ? { 'stroke-opacity': RING_OPACITY[ring] } : {})
				});
			});
			if (stars.length)
				children += el('path', {
					d: stars.join(' '),
					stroke: starColor,
					'stroke-width': thread * 0.8,
					'stroke-linejoin': 'round',
					'stroke-dasharray': starStitch
				});
			if (children)
				out += el(
					'g',
					{
						fill: 'none',
						stroke: color,
						'stroke-width': thread,
						'stroke-linecap': 'round',
						'stroke-dasharray': stitch,
						'stroke-dashoffset': dashOffset
					},
					children
				);
		}
		return out;
	}
};

export default sashiko;
