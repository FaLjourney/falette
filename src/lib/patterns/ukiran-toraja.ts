import { hexToOklch, oklchToHex, type Oklch } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 3 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.3, step: 0.05, default: 1 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.02,
	max: 0.1,
	step: 0.005,
	default: 0.05
};

const COLORS = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Jarak sudut hue OKLCH, 0–180. */
function hueDistance(a: number, b: number): number {
	const d = Math.abs(a - b) % 360;
	return Math.min(d, 360 - d);
}

/**
 * Urutkan warna palet dari yang hue-nya terdekat ke hue sasaran. Warna
 * nyaris akromatik (kroma < 0,025) hue-nya tak bermakna, jadi jaraknya
 * dianggap terjauh, dan warna pudar (kroma < 0,09) kena penalti jarak:
 * krem palet tidak boleh mengalahkan kuning atau merah jenuh hanya
 * karena hue kebetulannya sedikit lebih dekat sasaran. Seri dipecah
 * kroma terbesar, lalu urutan slot palet (sort stabil), jadi
 * deterministik.
 */
function rankByHue(colors: readonly Oklch[], target: number): Oklch[] {
	const distance = (c: Oklch) =>
		c.c < 0.025 ? 180 : hueDistance(c.h, target) + Math.max(0, 0.09 - c.c) * 400;
	return [...colors].sort((a, b) => distance(a) - distance(b) || b.c - a.c);
}

/**
 * Cat turunan dari satu warna palet: hue-nya dipertahankan, terang dan
 * kroma dipasang ke pita peran ukiran (lihat generate). Palet pastel
 * murni tidak punya pasangan tinta–dasar yang terbaca, jadi seperti
 * Eclipse terang peran dipasang absolut dari hue palet, bukan diambil
 * apa adanya; hue dan kroma relatif tetap milik palet pengguna.
 */
function paint(src: Oklch, l: number, c: number): string {
	return `#${oklchToHex({ l, c, h: src.h })}`;
}

/** Subpath belah ketupat tegak: setengah lebar `rx`, setengah tinggi `ry`. */
function diamondPath(cx: number, cy: number, rx: number, ry: number): string {
	return (
		`M${num(cx)} ${num(cy - ry)} L${num(cx + rx)} ${num(cy)} ` +
		`L${num(cx)} ${num(cy + ry)} L${num(cx - rx)} ${num(cy)} Z`
	);
}

/** Subpath lingkaran penuh untuk cakram dan titik manik. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)} ${num(cy)} A${num(r)} ${num(r)} 0 1 0 ${num(cx + r)} ${num(cy)} ` +
		`A${num(r)} ${num(r)} 0 1 0 ${num(cx - r)} ${num(cy)} Z`
	);
}

/**
 * Spiral kait pa'kapu' baka: sulur pakis yang menggulung ke dalam, bukan
 * spiral lingkaran generik. Mulai dari titik bawah luar (tempat tangkai
 * menyambung), berputar 1,6 putaran sambil menyusut; `dir` membalik arah
 * gulungan supaya sepasang sulur saling berhadapan.
 */
function curlPath(cx: number, cy: number, r: number, dir: number): string {
	const steps = 26;
	let d = '';
	for (let i = 0; i <= steps; i++) {
		const f = i / steps;
		const angle = Math.PI / 2 + dir * f * Math.PI * 3.2;
		const radius = r * (1 - f * 0.82);
		const x = cx + Math.cos(angle) * radius;
		const y = cy + Math.sin(angle) * radius;
		d += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)} `;
	}
	return d.trim();
}

interface MotifColors {
	ground: string;
	ink: string;
	accent: string;
	detail: string;
}

/**
 * Satu motif tengah panel pa'ssura. `r` setengah ukuran motif, `t` tebal
 * garis ukiran. Empat ragam bergilir antar-panel: sulur pa'kapu' baka,
 * matahari pa'bare' allo, belah ketupat bersarang, dan pa'pollo gayang
 * (keris tegak) diapit tumpal berundak.
 */
function motif(
	kind: number,
	cx: number,
	cy: number,
	r: number,
	t: number,
	flip: number,
	c: MotifColors
): string {
	const line = {
		fill: 'none',
		stroke: c.ink,
		'stroke-width': t,
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round'
	};
	if (kind === 0) {
		// Sepasang sulur pakis berhadapan, tangkainya turun bertemu di
		// belah ketupat pangkal; garis daun kecil menyilang tangkai.
		let curls = '';
		let stems = '';
		let leaves = '';
		let dots = '';
		for (const side of [-1, 1]) {
			const sx = cx + side * r * 0.52;
			const sy = cy - r * 0.44;
			curls += curlPath(sx, sy, r * 0.46, side * flip) + ' ';
			dots += circlePath(sx, sy, r * 0.09);
			stems +=
				`M${num(sx)} ${num(sy + r * 0.46)} ` +
				`Q${num(cx + side * r * 0.58)} ${num(cy + r * 0.42)} ${num(cx)} ${num(cy + r * 0.74)} `;
			for (let i = 0; i < 3; i++) {
				const f = 0.25 + i * 0.24;
				const lx = sx + (cx - sx) * f * f;
				const ly = sy + r * 0.46 + (cy + r * 0.74 - sy - r * 0.46) * f;
				leaves +=
					`M${num(lx)} ${num(ly)} ` + `L${num(lx + side * r * 0.22)} ${num(ly - r * 0.13)} `;
			}
		}
		return (
			el('path', { d: stems.trim(), ...line }) +
			el('path', {
				d: leaves.trim(),
				fill: 'none',
				stroke: c.accent,
				'stroke-width': t * 0.65,
				'stroke-linecap': 'round'
			}) +
			el('path', { d: curls.trim(), ...line }) +
			el('path', { d: dots, fill: c.detail }) +
			el('path', {
				d: diamondPath(cx, cy + r * 0.8, r * 0.2, r * 0.26),
				fill: c.accent,
				stroke: c.ink,
				'stroke-width': t * 0.7,
				'stroke-linejoin': 'miter'
			})
		);
	}
	if (kind === 1) {
		// Pa'bare' allo: cakram matahari bersinar segitiga tegas,
		// warna sinar bergantian seperti ukiran dicat dua warna.
		let raysA = '';
		let raysB = '';
		for (let i = 0; i < 12; i++) {
			const a = (i / 12) * Math.PI * 2;
			const spread = Math.PI / 12;
			const tip = `${num(cx + Math.cos(a) * r)} ${num(cy + Math.sin(a) * r)}`;
			const b1 =
				`${num(cx + Math.cos(a - spread) * r * 0.6)} ` +
				`${num(cy + Math.sin(a - spread) * r * 0.6)}`;
			const b2 =
				`${num(cx + Math.cos(a + spread) * r * 0.6)} ` +
				`${num(cy + Math.sin(a + spread) * r * 0.6)}`;
			const tri = `M${b1} L${tip} L${b2} Z`;
			if (i % 2 === 0) raysA += tri;
			else raysB += tri;
		}
		return (
			el('path', {
				d: raysA,
				fill: c.accent,
				stroke: c.ink,
				'stroke-width': t * 0.55,
				'stroke-linejoin': 'miter'
			}) +
			el('path', {
				d: raysB,
				fill: c.detail,
				stroke: c.ink,
				'stroke-width': t * 0.55,
				'stroke-linejoin': 'miter'
			}) +
			el('circle', {
				cx,
				cy,
				r: r * 0.62,
				fill: c.ground,
				stroke: c.ink,
				'stroke-width': t
			}) +
			el('circle', { cx, cy, r: r * 0.4, fill: c.accent }) +
			el('path', { d: diamondPath(cx, cy, r * 0.2, r * 0.26), fill: c.ink })
		);
	}
	if (kind === 2) {
		// Belah ketupat bersarang berlapis dengan manik di empat sudut
		// diagonal, seperti susunan geometri tegas pa'sala'bi.
		let beads = '';
		for (const dx of [-1, 1]) {
			for (const dy of [-1, 1]) {
				beads += circlePath(cx + dx * r * 0.78, cy + dy * r * 0.78, r * 0.1);
			}
		}
		return (
			el('path', {
				d: diamondPath(cx, cy, r, r),
				fill: c.accent,
				stroke: c.ink,
				'stroke-width': t,
				'stroke-linejoin': 'miter'
			}) +
			el('path', {
				d: diamondPath(cx, cy, r * 0.72, r * 0.72),
				fill: c.ground,
				stroke: c.ink,
				'stroke-width': t * 0.7,
				'stroke-linejoin': 'miter'
			}) +
			el('path', {
				d: diamondPath(cx, cy, r * 0.46, r * 0.46),
				fill: c.detail,
				stroke: c.ink,
				'stroke-width': t * 0.7,
				'stroke-linejoin': 'miter'
			}) +
			el('path', { d: diamondPath(cx, cy, r * 0.18, r * 0.18), fill: c.ink }) +
			el('path', { d: beads, fill: c.detail, stroke: c.ink, 'stroke-width': t * 0.45 })
		);
	}
	// Pa'pollo gayang: belah ketupat keris tegak di tengah, diapit
	// kolom tumpal segitiga berundak yang menghadap keluar.
	let tumpalA = '';
	let tumpalB = '';
	for (const side of [-1, 1]) {
		for (let i = 0; i < 3; i++) {
			const ty = cy + (i - 1) * r * 0.64;
			const baseX = cx + side * r * 0.52;
			const tri =
				`M${num(baseX)} ${num(ty - r * 0.27)} ` +
				`L${num(cx + side * r)} ${num(ty)} ` +
				`L${num(baseX)} ${num(ty + r * 0.27)} Z`;
			if ((i + (side > 0 ? 1 : 0)) % 2 === 0) tumpalA += tri;
			else tumpalB += tri;
		}
	}
	return (
		el('path', {
			d: tumpalA,
			fill: c.detail,
			stroke: c.ink,
			'stroke-width': t * 0.55,
			'stroke-linejoin': 'miter'
		}) +
		el('path', {
			d: tumpalB,
			fill: c.accent,
			stroke: c.ink,
			'stroke-width': t * 0.55,
			'stroke-linejoin': 'miter'
		}) +
		el('path', {
			d: diamondPath(cx, cy, r * 0.3, r),
			fill: c.accent,
			stroke: c.ink,
			'stroke-width': t,
			'stroke-linejoin': 'miter'
		}) +
		el('path', {
			d: diamondPath(cx, cy, r * 0.16, r * 0.58),
			fill: c.ground,
			stroke: c.ink,
			'stroke-width': t * 0.6,
			'stroke-linejoin': 'miter'
		}) +
		el('circle', { cx, cy, r: r * 0.09, fill: c.detail })
	);
}

/**
 * Ukiran Toraja (pa'ssura) pada dinding tongkonan: panel-panel persegi
 * berbingkai ganda dengan balok sudut dan deret tumpal di tepi atas,
 * isinya bergilir antara sulur pa'kapu' baka, matahari pa'bare' allo,
 * belah ketupat bersarang, dan pa'pollo gayang.
 *
 * Warna mengikuti cat ukiran Toraja — hitam, putih kapur, merah, kuning —
 * sejauh palet pengguna menyediakannya: aksen diambil dari warna palet
 * yang hue-nya terdekat merah, detail dari yang terdekat kuning, warna
 * kelima yang hue-nya terjauh dari keduanya jadi bingkai dalam. Palet
 * tanpa merah/kuning (mis. biru laut) tetap memakai hue paletnya sendiri
 * dalam struktur peran yang sama. Terang tiap peran dipasang ke pita
 * tetap menurut polaritas latar, jadi tinta hitam di atas dasar putih
 * (atau sebaliknya di varian gelap) selalu berkontras tinggi apa pun
 * palet dan seed-nya; seed hanya memilih skema di antara kandidat
 * terdekat merah/kuning, tidak pernah memutar peran secara buta.
 */
const ukiranToraja: PatternModule = {
	id: 'ukiran-toraja',
	name: 'Ukiran Toraja',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, thickness: THICKNESS },
	// Panel lebih sedikit dan garis lebih tebal di thumbnail supaya
	// bingkai dan motif tengahnya tetap terbaca kecil.
	thumbParams: { density: 2, size: 1, thickness: 0.07 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const size = Number(params.size);
		const thickness = Number(params.thickness);
		// Density menghitung panel menyusuri sisi pendek kanvas, jadi
		// potret tidak berubah tetapi lanskap tidak lagi jadi tiga panel
		// raksasa terkliping: 1920×1080 pada density 3 jadi 6×3 panel.
		// Batas luas menjaga jumlah panel pada aspek ekstrem.
		const cell = Math.max(Math.min(width, height) / density, Math.sqrt((width * height) / 200));
		const cols = Math.ceil(width / cell);
		const rows = Math.ceil(height / cell);
		const startX = (width - cols * cell) / 2;
		const startY = (height - rows * cell) / 2;
		const gap = cell * 0.07;
		const panel = cell - gap;
		const t = Math.max(0.75, panel * thickness);
		const r = panel * 0.31 * size;

		// Seed: skema warna, ragam motif panel pertama, fase papan
		// catur dasar panel, dan arah gulungan sulur.
		const scheme = Math.floor(rng() * COLORS);
		const kindOffset = Math.floor(rng() * 4);
		const phase = rng() < 0.5 ? 0 : 1;
		const flip = rng() < 0.5 ? 1 : -1;

		// Peran cat Toraja dari hue palet: aksen terdekat merah
		// (hue OKLCH ≈28), detail terdekat kuning (≈92). Empat skema
		// seed berkisar di dua kandidat terdekat tiap peran; skema
		// terakhir memakai kandidat pertama keduanya tetapi tint
		// dasarnya dari kuning, bukan merah. Pita terang di bawah
		// sama untuk semua skema, jadi guard kontras tak pernah lepas.
		const palette = colors.map((hex) => hexToOklch(hex.slice(1)));
		const reds = rankByHue(palette, 28);
		const yellows = rankByHue(palette, 92);
		const accentSrc = scheme === 4 ? reds[0] : reds[scheme % 2];
		let detailSrc = scheme === 4 ? yellows[0] : yellows[Math.floor(scheme / 2)];
		if (detailSrc === accentSrc) detailSrc = yellows.find((c) => c !== accentSrc) ?? accentSrc;
		// Warna kelima: sisa palet yang hue-nya terjauh dari aksen dan
		// detail, untuk bingkai dalam — jejak palet di luar empat cat.
		const frameSrc =
			palette
				.filter((c) => c !== accentSrc && c !== detailSrc)
				.sort(
					(a, b) =>
						Math.min(hueDistance(b.h, accentSrc.h), hueDistance(b.h, detailSrc.h)) -
							Math.min(hueDistance(a.h, accentSrc.h), hueDistance(a.h, detailSrc.h)) || b.c - a.c
				)[0] ?? accentSrc;

		// Pita terang per peran menurut polaritas latar (terang latar
		// terkunci engine di L≈0,95 / 0,24). Terang: dasar putih kapur
		// dan tint pucat aksen, tinta hitam; gelap: dasar hitam dan
		// tint gelap aksen, tinta putih. Kroma lantai kecil menjaga
		// palet akromatik tetap akromatik.
		const light = hexToOklch(background.slice(1)).l > 0.5;
		const tintSrc = scheme === 4 ? detailSrc : accentSrc;
		const groundA = light
			? paint(tintSrc, 0.96, Math.min(tintSrc.c, 0.025))
			: paint(tintSrc, 0.16, Math.min(tintSrc.c, 0.04));
		const groundB = light
			? paint(tintSrc, 0.89, clamp(tintSrc.c, 0.015, 0.065))
			: paint(tintSrc, 0.27, clamp(tintSrc.c, 0.02, 0.09));
		const ink = light
			? paint(tintSrc, 0.18, Math.min(tintSrc.c, 0.045))
			: paint(detailSrc, 0.95, Math.min(detailSrc.c, 0.03));
		const accent = paint(accentSrc, light ? 0.5 : 0.64, clamp(accentSrc.c * 1.15, 0.02, 0.17));
		const detail = paint(detailSrc, light ? 0.7 : 0.83, clamp(detailSrc.c * 1.15, 0.02, 0.15));
		const frame = paint(frameSrc, light ? 0.38 : 0.72, clamp(frameSrc.c * 1.1, 0.02, 0.14));

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const x = startX + col * cell + gap / 2;
				const y = startY + row * cell + gap / 2;
				const cx = x + panel / 2;
				const cy = y + panel / 2;
				const ground = (col + row + phase) % 2 === 0 ? groundA : groundB;
				// Dasar panel dan bingkai luar tebal.
				out += el('rect', {
					x,
					y,
					width: panel,
					height: panel,
					fill: ground,
					stroke: ink,
					'stroke-width': t
				});
				// Bingkai dalam tipis dengan balok persegi di sudutnya.
				const inset = panel * 0.09;
				out += el('rect', {
					x: x + inset,
					y: y + inset,
					width: panel - inset * 2,
					height: panel - inset * 2,
					fill: 'none',
					stroke: frame,
					'stroke-width': t * 0.55
				});
				const block = panel * 0.055;
				let corners = '';
				for (const dx of [inset, panel - inset]) {
					for (const dy of [inset, panel - inset]) {
						corners +=
							`M${num(x + dx - block / 2)} ${num(y + dy - block / 2)} ` +
							`h${num(block)} v${num(block)} h${num(-block)} Z`;
					}
				}
				out += el('path', { d: corners, fill: frame });
				// Deret tumpal kecil di antara dua bingkai, tepi atas
				// dan bawah panel, menghadap ke motif tengah.
				let frieze = '';
				const teeth = 5;
				for (let i = 0; i < teeth; i++) {
					const tx = x + inset + ((panel - inset * 2) * (i + 0.5)) / teeth;
					const tw = ((panel - inset * 2) / teeth) * 0.32;
					frieze +=
						`M${num(tx - tw)} ${num(y + inset * 0.35)} L${num(tx + tw)} ` +
						`${num(y + inset * 0.35)} L${num(tx)} ${num(y + inset * 0.95)} Z` +
						`M${num(tx - tw)} ${num(y + panel - inset * 0.35)} L${num(tx + tw)} ` +
						`${num(y + panel - inset * 0.35)} L${num(tx)} ` +
						`${num(y + panel - inset * 0.95)} Z`;
				}
				// Tumpal tanpa garis tepi memakai aksen yang lebih
				// dalam, bukan detail pucat yang hilang di dasar putih.
				out += el('path', { d: frieze, fill: accent });
				const kind = (kindOffset + col + row * 2) % 4;
				out += motif(kind, cx, cy, r, t, flip, { ground, ink, accent, detail });
			}
		}
		return out;
	}
};

export default ukiranToraja;
