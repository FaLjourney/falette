import { circleEl, polygonEl, ribbon, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.08, max: 0.5, step: 0.02, default: 0.2 };
const ANGLE: NumberParamDef = { type: 'number', min: -30, max: 30, step: 1, default: 7 };

const COLORS = 5;

/** City blocks seen from above, cut by avenues, a ring road, and one boulevard. */
const streetMap: PatternModule = {
	id: 'street-map',
	name: 'Street Map',
	category: 'landscape',
	params: { density: DENSITY, thickness: THICKNESS, angle: ANGLE },
	// Blok besar di thumbnail supaya jaringan jalannya terbaca.
	thumbParams: { density: 5, thickness: 0.24, angle: 10 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const unit = Math.min(width, height);
		// Lantai spacing menjaga jumlah elemen tetap kecil di rasio ekstrem.
		const spacing = Math.max(unit / density, Math.sqrt((width * height) / 1800));
		const cx = width / 2;
		const cy = height / 2;
		// Seed: kemiringan grid, titik fokus, arah boulevard, dan offset warna.
		const tilt = (Number(params.angle) + (rng() - 0.5) * 10) * (Math.PI / 180);
		const cos = Math.cos(tilt);
		const sin = Math.sin(tilt);
		const fx = cx + (rng() - 0.5) * unit * 0.36;
		const fy = cy + (rng() - 0.5) * unit * 0.36;
		const ringR = unit * (0.3 + rng() * 0.14);
		const ringSquash = 0.72 + rng() * 0.2;
		const boulevardAngle = tilt + (rng() < 0.5 ? -1 : 1) * (0.65 + rng() * 0.35);
		const boulevardOffset = (rng() - 0.5) * unit * 0.5;
		const colorOffset = Math.floor(rng() * COLORS);

		// Titik lokal grid (origin di tengah kanvas) ke koordinat kanvas.
		const place = (x: number, y: number): [number, number] => [
			cx + x * cos - y * sin,
			cy + x * sin + y * cos
		];
		const block = (x0: number, y0: number, x1: number, y1: number, fill: string) =>
			polygonEl([place(x0, y0), place(x1, y0), place(x1, y1), place(x0, y1)], width, height, {
				fill
			});
		// Inset sepasang sisi; avenue (tiap 4 jalan) lebih lebar, totalnya dibatasi
		// supaya blok tidak hilang saat thickness maksimum.
		const roadHalf = (spacing * thickness) / 2;
		const insets = (a: number, b: number): [number, number] => {
			let left = roadHalf * (a % 4 === 0 ? 2.6 : 1);
			let right = roadHalf * (b % 4 === 0 ? 2.6 : 1);
			const total = left + right;
			const cap = spacing * 0.72;
			if (total > cap) {
				left *= cap / total;
				right *= cap / total;
			}
			return [left, right];
		};

		let out = el('rect', { width, height, fill: background });
		const n = Math.ceil((Math.hypot(width, height) / 2 + spacing) / spacing);
		for (let j = -n; j < n; j++) {
			for (let i = -n; i < n; i++) {
				// Seed per blok: jenis blok, arah belah, dan variasi kecil.
				const roll = rng();
				const roll2 = rng();
				const roll3 = rng();
				const [mx, my] = place((i + 0.5) * spacing, (j + 0.5) * spacing);
				if (mx < -spacing || mx > width + spacing || my < -spacing || my > height + spacing)
					continue;
				// Warna per distrik: sektor arah dan pita jarak dari titik fokus,
				// bukan bergilir per blok, supaya kawasan kotanya terbaca.
				const dx = mx - fx;
				const dy = my - fy;
				const sector = Math.floor(((Math.atan2(dy, dx) + Math.PI) / Math.PI) * 3);
				const band = Math.floor(Math.hypot(dx, dy) / (spacing * 1.35));
				const shift = roll3 < 0.18 ? 1 : 0;
				const color = colors[(sector + band + colorOffset + shift) % COLORS];
				if (roll < 0.16) {
					// Blok kosong: taman kecil di tengahnya.
					out += circleEl(mx, my, spacing * (0.1 + roll2 * 0.08), width, height, {
						fill: color
					});
					continue;
				}
				const [inL, inR] = insets(i, i + 1);
				const [inT, inB] = insets(j, j + 1);
				const x0 = i * spacing + inL;
				const x1 = (i + 1) * spacing - inR;
				const y0 = j * spacing + inT;
				const y1 = (j + 1) * spacing - inB;
				if (roll < 0.38) {
					// Blok terbelah gang kecil, separuhnya kadang warna tetangga.
					const alley = spacing * 0.035;
					const other =
						colors[(sector + band + colorOffset + shift + (roll3 < 0.5 ? 1 : 0)) % COLORS];
					if (roll2 < 0.5) {
						const mid = (x0 + x1) / 2;
						out += block(x0, y0, mid - alley, y1, color);
						out += block(mid + alley, y0, x1, y1, other);
					} else {
						const mid = (y0 + y1) / 2;
						out += block(x0, y0, x1, mid - alley, color);
						out += block(x0, mid + alley, x1, y1, other);
					}
				} else {
					const shrink = roll2 * spacing * 0.07;
					out += block(x0 + shrink, y0 + shrink, x1 - shrink, y1 - shrink, color);
				}
			}
		}

		// Jalan besar digambar di atas blok: permukaan sewarna latar yang
		// memotong blok, lalu garis tengah putus-putus satu warna palet.
		// Keduanya ribbon fill yang dipotong persis di tepi kanvas oleh
		// polygonEl, bukan stroke yang meluber keluar viewBox.
		const casing = spacing * 0.62;
		const centre = Math.max(1, spacing * 0.045);
		const dashOn = spacing * 0.22;
		const dashPeriod = dashOn + spacing * 0.16;
		const road = (points: Point[], accent: string, closed = false) => {
			let drawn = '';
			if (closed) {
				// ribbon() terbuka, jadi bungkus jalur dengan titik sebelum dan
				// sesudah sambungan: offset di titik sambungan lalu memakai miter
				// kedua segmennya. Sisi luar dan dalam diambil sebagai poligon
				// cincin yang celah sambungannya selebar nol (dilewati dua arah).
				const wrapped = [points[points.length - 1], ...points, points[0], points[1]];
				const outline = ribbon(wrapped, casing);
				const left = outline.slice(0, wrapped.length).slice(1, -2);
				const right = outline.slice(wrapped.length).reverse().slice(1, -2);
				const band = [...left, left[0], right[0], ...right.slice(1).reverse(), right[0]];
				drawn += polygonEl(band, width, height, { fill: background });
			} else {
				drawn += polygonEl(ribbon(points, casing), width, height, { fill: background });
			}
			// Garis tengah: potong jalur per dash dari titik awalnya (fase yang
			// sama seperti stroke-dasharray), tiap potongan ribbon fill sendiri.
			const segments: [Point, Point][] = points.slice(1).map((p, i) => [points[i], p]);
			if (closed) segments.push([points[points.length - 1], points[0]]);
			const lengths = segments.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
			const total = lengths.reduce((sum, len) => sum + len, 0);
			const at = (dist: number): Point => {
				let acc = 0;
				for (let s = 0; s < segments.length; s++) {
					if (dist <= acc + lengths[s] || s === segments.length - 1) {
						const [a, b] = segments[s];
						const t = lengths[s] === 0 ? 0 : (dist - acc) / lengths[s];
						return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
					}
					acc += lengths[s];
				}
				return points[0];
			};
			// Jarak kumulatif tiap titik sudut, untuk dash yang membelok di sana.
			const corners: { dist: number; point: Point }[] = [];
			let acc = 0;
			segments.forEach(([, b], s) => {
				acc += lengths[s];
				corners.push({ dist: acc, point: b });
			});
			for (let start = 0; start < total; start += dashPeriod) {
				const end = Math.min(start + dashOn, total);
				const dashPoints = [
					at(start),
					...corners.filter((c) => c.dist > start && c.dist < end).map((c) => c.point),
					at(end)
				];
				drawn += polygonEl(ribbon(dashPoints, centre), width, height, { fill: accent });
			}
			return drawn;
		};

		// Ring road elips mengelilingi titik fokus.
		const ring: Point[] = [];
		for (let k = 0; k < 56; k++) {
			const a = (k / 56) * Math.PI * 2;
			const lx = Math.cos(a) * ringR;
			const ly = Math.sin(a) * ringR * ringSquash;
			ring.push([fx + lx * cos - ly * sin, fy + lx * sin + ly * cos]);
		}
		out += road(ring, colors[(colorOffset + 1) % COLORS], true);

		// Boulevard diagonal memotong grid.
		const dirX = Math.cos(boulevardAngle);
		const dirY = Math.sin(boulevardAngle);
		const px = cx - dirY * boulevardOffset;
		const py = cy + dirX * boulevardOffset;
		const reach = Math.hypot(width, height) / 2 + spacing;
		out += road(
			[
				[px - dirX * reach, py - dirY * reach],
				[px + dirX * reach, py + dirY * reach]
			],
			colors[(colorOffset + 3) % COLORS]
		);

		// Plaza di titik fokus.
		out += circleEl(fx, fy, spacing * 0.34, width, height, { fill: background });
		out += circleEl(fx, fy, spacing * 0.14, width, height, {
			fill: colors[(colorOffset + 2) % COLORS]
		});
		return out;
	}
};

export default streetMap;
