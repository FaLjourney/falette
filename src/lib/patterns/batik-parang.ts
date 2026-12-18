import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const ANGLE: NumberParamDef = { type: 'number', min: 15, max: 75, step: 5, default: 45 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.4, step: 0.05, default: 1 };

const COLORS = 5;
/**
 * Posisi sampel sepanjang satu motif S, lebih rapat di ujung supaya
 * ujungnya runcing; dihaluskan jadi kurva Bézier.
 */
const SAMPLE_T = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1];

type Point = [number, number];
type Project = (u: number, v: number) => Point;

const pt = ([x, y]: Point) => `${num(x)} ${num(y)}`;

/**
 * Ruas Bézier kubik (Catmull-Rom) melewati semua titik, tanpa perintah
 * awal: titik pertama dianggap posisi pena saat ini. Ruas sesudah yang
 * pertama memakai perintah S: titik kontrol pertamanya adalah cerminan
 * titik kontrol kedua ruas sebelumnya persis pada kurva Catmull-Rom,
 * jadi geometrinya sama dengan satu titik lebih sedikit per ruas.
 */
function curveSegments(points: Point[]): string {
	let d = '';
	for (let i = 0; i < points.length - 1; i++) {
		const p0 = points[Math.max(0, i - 1)];
		const p1 = points[i];
		const p2 = points[i + 1];
		const p3 = points[Math.min(points.length - 1, i + 2)];
		const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
		if (i === 0) {
			const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
			d += ` C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
		} else {
			d += ` S${pt(c2)} ${pt(p2)}`;
		}
	}
	return d;
}

/**
 * Titik-titik kedua sisi satu bilah S parang dalam koordinat lokal
 * (relatif pusat bilah): garis tengahnya gelombang sinus sepanjang
 * sumbu u, lebarnya menipis ke kedua ujung runcing dan membesar di
 * tengah, seperti lidah ombak yang tak putus.
 */
function bladePoints(length: number, width: number, amp: number, flip: number): [Point[], Point[]] {
	const left: Point[] = [];
	const right: Point[] = [];
	for (const t of SAMPLE_T) {
		const x = (t - 0.5) * length;
		const y = flip * amp * Math.sin(2 * Math.PI * (t - 0.5));
		// Turunan garis tengah untuk arah normal penampang bilah.
		const dx = length;
		const dy = flip * amp * 2 * Math.PI * Math.cos(2 * Math.PI * (t - 0.5));
		const norm = Math.hypot(dx, dy);
		const nx = -dy / norm;
		const ny = dx / norm;
		// Profil lebar asimetris: pangkal sedikit lebih gemuk dari ujungnya.
		const half = (width / 2) * Math.sin(Math.PI * t) ** 0.8 * (1.15 - 0.3 * t);
		left.push([x + nx * half, y + ny * half]);
		right.push([x - nx * half, y - ny * half]);
	}
	return [left, right];
}

/** Titik garis tengah S untuk isen-isen di dalam bilah (koordinat lokal). */
function centerlinePoints(length: number, amp: number, flip: number): Point[] {
	const points: Point[] = [];
	// Empat titik cukup untuk lengkung S isen-isen; lebih banyak hanya
	// menambah byte tanpa mengubah garisnya secara kasat mata.
	for (let i = 0; i < 4; i++) {
		const t = 0.14 + (0.72 * i) / 3;
		const x = (t - 0.5) * length;
		const y = flip * amp * Math.sin(2 * Math.PI * (t - 0.5));
		points.push([x, y]);
	}
	return points;
}

/**
 * Kotak batas (minX, maxX, minY, maxY) relatif pusat motif sesudah
 * diputar sebesar sudut baris, dari titik sampel dan titik kontrol
 * kurvanya, jadi kurva Bézier-nya pasti di dalam kotak ini. Dipakai
 * untuk melewati motif yang seluruhnya di luar kanvas.
 */
function projectedBounds(
	sequences: Point[][],
	cos: number,
	sin: number,
	pad: number
): [number, number, number, number] {
	let minX = Infinity;
	let maxX = -Infinity;
	let minY = Infinity;
	let maxY = -Infinity;
	const visit = ([u, v]: Point) => {
		const x = u * cos - v * sin;
		const y = u * sin + v * cos;
		if (x < minX) minX = x;
		if (x > maxX) maxX = x;
		if (y < minY) minY = y;
		if (y > maxY) maxY = y;
	};
	for (const points of sequences) {
		for (const point of points) visit(point);
		for (let i = 0; i < points.length - 1; i++) {
			const p0 = points[Math.max(0, i - 1)];
			const p1 = points[i];
			const p2 = points[i + 1];
			const p3 = points[Math.min(points.length - 1, i + 2)];
			visit([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]);
			visit([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]);
		}
	}
	return [minX - pad, maxX + pad, minY - pad, maxY + pad];
}

/** Subpath satu bilah S parang berpusat di (cu, cv). */
function bladePath(
	cu: number,
	cv: number,
	left: Point[],
	right: Point[],
	project: Project
): string {
	const projectedLeft = left.map(([u, v]) => project(cu + u, cv + v));
	const projectedRight = right.map(([u, v]) => project(cu + u, cv + v)).reverse();
	// Kedua sisi bertemu di ujung runcing, jadi sisi kanan tinggal
	// dilanjutkan dari ujung akhir sisi kiri.
	return `M${pt(projectedLeft[0])}${curveSegments(projectedLeft)}${curveSegments(projectedRight)} Z`;
}

/** Subpath garis tengah S untuk isen-isen di dalam bilah. */
function centerlinePath(cu: number, cv: number, points: Point[], project: Project): string {
	const projected = points.map(([u, v]) => project(cu + u, cv + v));
	return `M${pt(projected[0])}${curveSegments(projected)}`;
}

/** Subpath lingkaran kecil untuk titik isen-isen di celah antar-baris. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)} ${num(cy)} A${num(r)} ${num(r)} 0 1 0 ${num(cx + r)} ${num(cy)} ` +
		`A${num(r)} ${num(r)} 0 1 0 ${num(cx - r)} ${num(cy)} Z`
	);
}

/**
 * Batik parang Jawa: bilah-bilah S melengkung tersusun dalam barisan
 * diagonal rapat yang berulang miring seperti ombak tak putus. Baris
 * berselang-seling digeser setengah langkah dan berganti warna, titik
 * kecil mengisi celahnya seperti isen-isen batik tulis.
 */
const batikParang: PatternModule = {
	id: 'batik-parang',
	name: 'Batik Parang',
	category: 'tiles-textiles',
	params: { density: DENSITY, angle: ANGLE, size: SIZE },
	// Baris lebih rapat dan bilah sedikit lebih ramping di thumbnail
	// supaya beberapa kolom bilah terlihat dan ritme diagonalnya
	// terbaca kecil, bukan dua bilah raksasa.
	thumbParams: { density: 7, size: 0.95 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const size = Math.min(SIZE.max, Math.max(SIZE.min, Number(params.size)));
		const rad = (Number(params.angle) * Math.PI) / 180;
		const cos = Math.cos(rad);
		const sin = Math.sin(rad);

		// Jarak baris dari sisi terpendek, dibatasi luas kanvas supaya
		// jumlah motif tetap wajar pada ukuran ekstrem (mis. sangat
		// lebar): satu bilah beserta isen-isennya mahal byte-nya, jadi
		// batasnya lebih ketat daripada pola bermotif sederhana. Batas
		// ini hanya bekerja pada rasio sangat ekstrem; ukuran biasa
		// tetap ditentukan sisi terpendek dan density.
		const rowSpacing = Math.max(
			Math.min(width, height) / density,
			Math.sqrt((width * height) / 300)
		);
		const colSpacing = rowSpacing * 2.2;
		// Ukuran bilah diredam di kedua ujung parameter size: panjangnya
		// hampir tetap menyambung langkah kolomnya (di minimum bilah
		// tidak terisolasi seperti koma, di maksimum tidak menumpuk
		// terlalu padat) dan yang terutama berubah adalah kegemukannya.
		// Pada size bawaan 1 hasilnya persis ukuran semula.
		const length = colSpacing * (0.96 + 0.12 * size);
		const bladeWidth = rowSpacing * (0.5 + 0.38 * size);
		const amp = rowSpacing * (0.18 + 0.12 * size);
		const stroke = Math.max(0.6, rowSpacing * 0.03);

		// Seed: rotasi peran warna, arah lengkung S, dan fase geser
		// keseluruhan motif; ritmenya sendiri tetap teratur.
		const offset = Math.floor(rng() * COLORS);
		const flip = rng() < 0.5 ? 1 : -1;
		const phaseU = rng() * colSpacing;
		const phaseV = rng() * rowSpacing;
		const fillA = colors[offset % COLORS];
		const fillB = colors[(offset + 1) % COLORS];
		const line = colors[(offset + 2) % COLORS];
		const inner = colors[(offset + 3) % COLORS];
		const dot = colors[(offset + 4) % COLORS];
		const dotRadius = rowSpacing * 0.075 * size;

		const cx = width / 2;
		const cy = height / 2;
		const project: Project = (u, v) => [cx + u * cos - v * sin, cy + u * sin + v * cos];

		// Bentuk bilah sama untuk semua motif, jadi titik lokal dan
		// kotak batasnya dihitung sekali; motif yang kotak batasnya
		// tidak menyentuh kanvas dilewati, begitu pula isen-isen yang
		// kotaknya sendiri sudah di luar walau bilahnya masih terlihat.
		const [left, right] = bladePoints(length, bladeWidth, amp, flip);
		const centerline = centerlinePoints(length, amp, flip);
		const bladeBox = projectedBounds([left, right], cos, sin, stroke);
		const innerBox = projectedBounds([centerline], cos, sin, stroke);

		// Semua motif digabung per lapisan jadi segelintir elemen path,
		// jadi jumlah elemen tetap kecil pada parameter maksimum.
		let dots = '';
		let fillsA = '';
		let fillsB = '';
		let inners = '';

		// Kisi dalam koordinat miring (u sepanjang baris diagonal, v
		// melintanginya) menutupi lingkaran luar kanvas.
		const extent = Math.hypot(width, height) / 2 + colSpacing;
		const rowFrom = Math.floor((-extent - phaseV) / rowSpacing);
		const rowTo = Math.ceil((extent - phaseV) / rowSpacing);
		const colFrom = Math.floor((-extent - phaseU) / colSpacing);
		const colTo = Math.ceil((extent - phaseU) / colSpacing);
		for (let row = rowFrom; row <= rowTo; row++) {
			const v = phaseV + row * rowSpacing;
			const shifted = ((row % 2) + 2) % 2 === 1;
			const rowShift = shifted ? colSpacing / 2 : 0;
			for (let col = colFrom; col <= colTo; col++) {
				const u = phaseU + rowShift + col * colSpacing;
				const [px, py] = project(u, v);
				if (
					px + bladeBox[1] < 0 ||
					px + bladeBox[0] > width ||
					py + bladeBox[3] < 0 ||
					py + bladeBox[2] > height
				) {
					continue;
				}
				const blade = bladePath(u, v, left, right, project);
				if (shifted) fillsB += blade;
				else fillsA += blade;
				if (
					px + innerBox[1] >= 0 &&
					px + innerBox[0] <= width &&
					py + innerBox[3] >= 0 &&
					py + innerBox[2] <= height
				) {
					inners += centerlinePath(u, v, centerline, project);
				}
				// Titik isen-isen di celah antara baris ini dan berikutnya.
				const [dx, dy] = project(u + colSpacing / 2, v + rowSpacing / 2);
				if (
					dx >= -dotRadius &&
					dx <= width + dotRadius &&
					dy >= -dotRadius &&
					dy <= height + dotRadius
				) {
					dots += circlePath(dx, dy, dotRadius);
				}
			}
		}

		let out = el('rect', { width, height, fill: background });
		// Garis canting menempel pada isian; baris kedua digambar sesudah
		// baris pertama sehingga bilahnya menimpa seperti anyaman.
		const bladeAttrs = {
			stroke: line,
			'stroke-width': stroke,
			'stroke-linejoin': 'round'
		};
		if (fillsA) out += el('path', { d: fillsA, fill: fillA, ...bladeAttrs });
		if (fillsB) out += el('path', { d: fillsB, fill: fillB, ...bladeAttrs });
		if (dots) out += el('path', { d: dots, fill: dot });
		if (inners) {
			out += el('path', {
				d: inners,
				fill: 'none',
				stroke: inner,
				'stroke-width': stroke * 1.1,
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default batikParang;
