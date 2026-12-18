import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1.2, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.25, max: 1, step: 0.05, default: 0.65 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Jalur fase bulan yang sedang membesar: sabit tipis di kiri bawah menanjak
 * jadi purnama di kanan atas, mengikuti busur orbit putus-putus yang samar.
 * Sisi gelap tiap bulan tetap digambar sebagai cakram sangat tipis supaya
 * bentuk fasenya terbaca, dan langitnya hanya diisi bintang-bintang kecil.
 */
const moonPhases: PatternModule = {
	id: 'moon-phases',
	name: 'Moon Phases',
	category: 'sky-weather',
	params: { layers: LAYERS, size: SIZE, spread: SPREAD },
	// Sebaran dilebarkan di thumbnail supaya deretan fasenya tetap terbaca
	// sebagai satu perjalanan, bukan gumpalan di tengah.
	thumbParams: { layers: 5, size: 1.1, spread: 0.85 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const count = Math.max(2, Math.round(Number(params.layers)));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);

		// Seed: rotasi palet, kemiringan dan lengkung jalur, seberapa tipis
		// sabit pertamanya, dan laju fasenya membesar.
		const colorOffset = Math.floor(rng() * COLORS);
		const bow = height * lerp(0.02, 0.09, rng());
		const centerX = width * lerp(0.47, 0.53, rng());
		const centerY = height * lerp(0.47, 0.53, rng());
		const firstPhase = lerp(0.05, 0.1, rng());
		const phaseRate = lerp(1.05, 1.25, rng());

		// Sebaran mengatur bentangan jalur: makin besar, makin jauh bulan
		// pertama dan terakhirnya dari tengah, secara mendatar maupun tegak.
		const spanX = width * lerp(0.46, 0.8, spread);
		const spanY = height * lerp(0.16, 0.46, spread);

		// Posisi tiap bulan di sepanjang jalur menanjak. Bulan ujung tetap di
		// tempatnya; yang di tengah digeser seed sedikit supaya jaraknya
		// tidak terasa seperti kisi, tanpa pernah saling mendahului.
		const centers: { x: number; y: number; t: number }[] = [];
		for (let i = 0; i < count; i++) {
			const base = i / (count - 1);
			const jitter = i === 0 || i === count - 1 ? 0 : (rng() - 0.5) * (0.3 / (count - 1));
			const t = base + jitter;
			centers.push({
				x: centerX + (t - 0.5) * spanX,
				y: centerY - (t - 0.5) * spanY - bow * Math.sin(Math.PI * t),
				t
			});
		}

		// Radius mengikuti jarak terdekat antarbulan, jadi bulan tetap besar
		// tanpa saling menimpa berapa pun jumlahnya; ukuran menskalakannya.
		// Radius juga dibatasi jarak pusat terdekat ke tepi kanvas: bulan
		// ujung pada lapisan sedikit dan sebaran lebar bisa sangat dekat ke
		// tepi, dan cakramnya tidak boleh terpotong. Batasnya dibagi 1,1
		// (faktor ukuran acak terbesar per bulan di bawah) dan dikurangi
		// setengah piksel supaya pembulatan koordinat SVG tidak menggeser
		// cakram melewati tepi. Batas tepi ini tidak ikut diskalakan ukuran,
		// jadi ukuran besar pun tetap muat; semua bulan menyusut seragam
		// supaya bulan purnama terakhir tidak kalah besar dari bulan tengah.
		let nearest = Infinity;
		for (let i = 1; i < count; i++) {
			const dx = centers[i].x - centers[i - 1].x;
			const dy = centers[i].y - centers[i - 1].y;
			nearest = Math.min(nearest, Math.hypot(dx, dy));
		}
		let edge = Infinity;
		for (const c of centers) {
			edge = Math.min(edge, c.x, width - c.x, c.y, height - c.y);
		}
		const baseRadius = Math.min(
			Math.min(nearest * 0.42, unit * 0.16) * size,
			Math.max(0, edge - 0.5) / 1.1
		);

		let out = el('rect', { width, height, fill: background });

		// Bintang kecil yang jarang, digambar sebelum bulan supaya bulan
		// selalu di depan. Jumlahnya dibatasi jauh di bawah batas elemen.
		const area = Math.min(3, (width * height) / (unit * unit));
		const starCount = Math.round(46 * area);
		for (let i = 0; i < starCount; i++) {
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * (0.0012 + rng() * rng() * 0.003),
				fill: colors[(i + colorOffset) % COLORS],
				opacity: lerp(0.2, 0.75, rng())
			});
		}

		// Garis orbit samar yang menghubungkan pusat-pusat bulan.
		const orbit = centers.map((c, i) => `${i === 0 ? 'M' : 'L'}${num(c.x)} ${num(c.y)}`).join(' ');
		out += el('path', {
			d: orbit,
			fill: 'none',
			stroke: colors[(colorOffset + 2) % COLORS],
			'stroke-width': Math.max(1, unit * 0.002),
			'stroke-dasharray': `${num(unit * 0.008)} ${num(unit * 0.016)}`,
			'stroke-linecap': 'round',
			opacity: 0.22
		});

		for (let i = 0; i < count; i++) {
			const { x: cx, y: cy, t } = centers[i];
			// Seed: tiap bulan sedikit berbeda ukurannya.
			const r = baseRadius * lerp(0.9, 1.1, rng());
			// Fraksi terang: dari sabit tipis sampai purnama penuh.
			const phase = lerp(firstPhase, 1, Math.pow(t, phaseRate));
			// Warna berjalan mengikuti palet dari bulan pertama ke terakhir.
			const colorIndex = (Math.round(t * (COLORS - 1)) + colorOffset) % COLORS;
			const fill = colors[colorIndex];
			const shade = colors[(colorIndex + 2) % COLORS];

			// Cahaya lembut di sekeliling bulan, makin kuat makin purnama.
			out += el('circle', {
				cx,
				cy,
				r: r * 1.45,
				fill,
				opacity: 0.05 + 0.07 * phase
			});
			// Cakram sisi gelap: sangat tipis, hanya untuk menunjukkan
			// lingkaran penuh bulannya di balik sabit.
			out += el('circle', { cx, cy, r, fill: shade, opacity: 0.14 });

			// Bentuk terang: setengah lingkaran luar di kanan, lalu terminator
			// berupa elips yang melengkung ke kanan saat sabit dan ke kiri
			// saat sudah lewat separuh, sampai jadi lingkaran penuh.
			const terminator = r * Math.abs(1 - 2 * phase);
			const sweep = phase < 0.5 ? 0 : 1;
			const d =
				`M${num(cx)} ${num(cy - r)} ` +
				`A${num(r)} ${num(r)} 0 0 1 ${num(cx)} ${num(cy + r)} ` +
				`A${num(terminator)} ${num(r)} 0 0 ${sweep} ${num(cx)} ${num(cy - r)} Z`;
			out += el('path', { d, fill });

			// Kawah samar, hanya yang benar-benar jatuh di sisi terang:
			// di dalam cakram dan di kanan garis terminator pada ketinggian itu.
			for (let crater = 0; crater < 4; crater++) {
				const dx = (rng() * 2 - 1) * r * 0.72;
				const dy = (rng() * 2 - 1) * r * 0.72;
				const craterR = r * lerp(0.07, 0.16, rng());
				const inside = Math.hypot(dx, dy) + craterR < r * 0.96;
				const terminatorX = (1 - 2 * phase) * Math.sqrt(Math.max(0, r * r - dy * dy));
				if (!inside || dx - craterR < terminatorX) continue;
				out += el('circle', {
					cx: cx + dx,
					cy: cy + dy,
					r: craterR,
					fill: shade,
					opacity: 0.18
				});
			}
		}
		return out;
	}
};

export default moonPhases;
