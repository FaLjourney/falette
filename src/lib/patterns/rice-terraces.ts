import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.25 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Pt = [number, number];

/** Luminansi relatif kasar, hanya untuk memilih warna air (terang) dan riser (gelap). */
function luminance(hex: string): number {
	const n = parseInt(hex.slice(1), 16);
	return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
}

/**
 * Garis tepi satu tingkat sebagai polyline terbuka. Sudut dibulatkan sejauh
 * `radius` (dibatasi separuh ruas tetangganya) supaya kelembutan melunakkan
 * anak tangga tanpa mengubah bidang datarnya jadi bukit mulus.
 */
function edgePath(pts: Pt[], radius: number): string {
	let d = `M${num(pts[0][0])} ${num(pts[0][1])}`;
	for (let i = 1; i < pts.length - 1; i++) {
		const [px, py] = pts[i - 1];
		const [cx, cy] = pts[i];
		const [nx, ny] = pts[i + 1];
		const inLen = Math.hypot(cx - px, cy - py);
		const outLen = Math.hypot(nx - cx, ny - cy);
		const cut = Math.min(radius, inLen / 2, outLen / 2);
		if (cut <= 0.01) {
			d += `L${num(cx)} ${num(cy)}`;
			continue;
		}
		const ax = cx - ((cx - px) / inLen) * cut;
		const ay = cy - ((cy - py) / inLen) * cut;
		const bx = cx + ((nx - cx) / outLen) * cut;
		const by = cy + ((ny - cy) / outLen) * cut;
		d += `L${num(ax)} ${num(ay)}Q${num(cx)} ${num(cy)} ${num(bx)} ${num(by)}`;
	}
	const [lx, ly] = pts[pts.length - 1];
	return `${d}L${num(lx)} ${num(ly)}`;
}

/** Tinggi tepi tingkat pada posisi x, interpolasi lurus antar titik tepinya. */
function edgeY(pts: Pt[], x: number): number {
	for (let i = 1; i < pts.length; i++) {
		if (x <= pts[i][0]) {
			const [x0, y0] = pts[i - 1];
			const [x1, y1] = pts[i];
			return x1 === x0 ? y1 : lerp(y0, y1, (x - x0) / (x1 - x0));
		}
	}
	return pts[pts.length - 1][1];
}

/**
 * Teras sawah bertingkat menuruni lereng: tiap tingkat bidang warna datar
 * bertepi tegas yang menapak turun dalam anak tangga pendek, dengan garis
 * air tipis di bibirnya dan pematang membagi petak-petaknya.
 */
const riceTerraces: PatternModule = {
	id: 'rice-terraces',
	name: 'Rice Terraces',
	category: 'landscape',
	params: { layers: LAYERS, curve: CURVE, softness: SOFTNESS },
	// Tingkat lebih sedikit di thumbnail supaya tangga dan garis airnya terbaca.
	thumbParams: { layers: 6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const curve = Number(params.curve);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);

		// Seed: arah lengkung lereng, kemiringannya, titik mulai teratas,
		// dan rotasi warna petak. Urutan rng tidak bergantung pada curve/
		// softness, jadi menggeser kedua slider itu tidak mengacak tata letak.
		const bowSign = rng() < 0.5 ? -1 : 1;
		const tilt = (rng() * 2 - 1) * height * 0.05;
		const topFrac = lerp(0.1, 0.18, rng());
		const colorOffset = Math.floor(rng() * COLORS);

		const byLight = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const riserColor = byLight[0];
		const waterColor = byLight[COLORS - 1];

		// Lengkung sama untuk semua tingkat, jadi jarak antar tingkat terjaga.
		const bow = (t: number) => bowSign * curve * height * 0.07 * Math.sin(Math.PI * t);
		// Jarak antar tingkat membesar ke bawah: tingkat dekat tampak lebih lebar.
		const baseY = (i: number) => height * lerp(topFrac, 1, Math.pow(i / layers, 1.3));
		// Lebar horizontal anak tangga antar bidang datar; kelembutan memanjangkannya.
		const riserRun = width * lerp(0.004, 0.018, softness);
		const corner = softness * unit * 0.03;

		// Tepi tiap tingkat: ruas-ruas datar pada ketinggian yang menapak
		// naik-turun sedikit, disambung anak tangga pendek yang tegas.
		const edges: Pt[][] = [];
		for (let i = 0; i < layers; i++) {
			const base = baseY(i);
			const spacing = (i + 1 < layers ? baseY(i + 1) : height) - base;
			const segments = 5 + Math.floor(rng() * 3);
			const weights = Array.from({ length: segments }, () => lerp(0.7, 1.3, rng()));
			const total = weights.reduce((sum, w) => sum + w, 0);
			const pts: Pt[] = [];
			let x = 0;
			let offset = 0;
			for (let s = 0; s < segments; s++) {
				const slot = (weights[s] / total) * width;
				offset = clamp(offset + (rng() * 2 - 1) * spacing * 0.35, -spacing * 0.32, spacing * 0.32);
				const t = (x + slot / 2) / width;
				const y = base + bow(t) + tilt * (t - 0.5) + offset;
				pts.push([x + (s === 0 ? 0 : riserRun), y]);
				pts.push([x + slot - (s === segments - 1 ? 0 : riserRun), y]);
				x += slot;
			}
			edges.push(pts);
		}

		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < layers; i++) {
			const pts = edges[i];
			const spacing = (i + 1 < layers ? baseY(i + 1) : height) - baseY(i);
			// Warna berputar melompat dua supaya petak bertetangga selalu beda
			// tahap tanam, bukan gradasi mulus.
			const fill = colors[(colorOffset + i * 2) % COLORS];
			const d = `${edgePath(pts, corner)}L${num(width)} ${num(height)}L0 ${num(height)}Z`;
			out += el('path', { d, fill });

			// Petak-petak dalam satu tingkat, dipisah pematang; tiap petak
			// diberi rona tipis sendiri. Rona digambar sampai dasar kanvas,
			// tingkat berikutnya menutup bagian di bawah tepinya.
			const plots = clamp(Math.round(3 * (width / height)), 2, 6) + Math.floor(rng() * 2);
			const weights = Array.from({ length: plots }, () => lerp(0.65, 1.4, rng()));
			const total = weights.reduce((sum, w) => sum + w, 0);
			const bounds: { x: number; slant: number }[] = [{ x: 0, slant: 0 }];
			let bx = 0;
			for (let p = 0; p < plots - 1; p++) {
				bx += (weights[p] / total) * width;
				bounds.push({ x: bx, slant: (rng() * 2 - 1) * spacing * 0.35 });
			}
			bounds.push({ x: width, slant: 0 });
			for (let p = 0; p < plots; p++) {
				const kind = rng();
				const amount = rng();
				if (kind >= 0.9) continue;
				const left = bounds[p];
				const right = bounds[p + 1];
				const top: Pt[] = [[left.x, edgeY(pts, left.x)]];
				for (const pt of pts) if (pt[0] > left.x && pt[0] < right.x) top.push(pt);
				top.push([right.x, edgeY(pts, right.x)]);
				const tint =
					edgePath(top, corner) +
					`L${num(right.x + right.slant)} ${num(height)}` +
					`L${num(left.x + left.slant)} ${num(height)}Z`;
				out += el('path', {
					d: tint,
					fill: kind < 0.45 ? '#ffffff' : '#000000',
					opacity: kind < 0.45 ? lerp(0.03, 0.11, amount) : lerp(0.03, 0.09, amount)
				});
			}

			// Bayangan riser tepat di bawah bibir tingkat; kelembutan
			// membuatnya lebih dalam dan lebih pudar.
			const riserDepth = spacing * lerp(0.1, 0.26, softness);
			const riserPts = pts.map(([x, y]): Pt => [x, y + riserDepth]).reverse();
			const riser =
				edgePath(pts, corner) + riserPts.map(([x, y]) => `L${num(x)} ${num(y)}`).join('') + 'Z';
			out += el('path', {
				d: riser,
				fill: riserColor,
				opacity: lerp(0.34, 0.18, softness)
			});

			// Garis air tipis menelusuri bibir tingkat.
			out += el('path', {
				d: edgePath(pts, corner),
				fill: 'none',
				stroke: waterColor,
				'stroke-width': Math.max(1, unit * lerp(0.003, 0.006, softness)),
				'stroke-linecap': 'round',
				opacity: lerp(0.95, 0.55, softness)
			});

			// Pematang antar petak, dari bibir tingkat ini ke bibir berikutnya.
			for (let p = 1; p < plots; p++) {
				const bound = bounds[p];
				const y0 = edgeY(pts, bound.x);
				const y1 = i + 1 < layers ? edgeY(edges[i + 1], bound.x + bound.slant) : height;
				out += el('path', {
					d: `M${num(bound.x)} ${num(y0)}L${num(bound.x + bound.slant)} ${num(y1)}`,
					fill: 'none',
					stroke: riserColor,
					'stroke-width': Math.max(1, unit * 0.003),
					opacity: 0.3
				});
			}
		}
		return out;
	}
};

export default riceTerraces;
