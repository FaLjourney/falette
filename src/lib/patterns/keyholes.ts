import { hexToOklch, oklchToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.45, max: 1.25, step: 0.05, default: 0.85 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Lubang kunci klasik berulang dalam grid selang-seling: lingkaran di atas
 * dengan celah segitiga melebar ke bawah, masing-masing di dalam pelat oval
 * seperti escutcheon pintu. Sebagian lubang menyala — cahaya tembus dari
 * balik pintu — dengan interior pucat terang dan halo di sekeliling
 * pelatnya; sisanya siluet warna palet pekat.
 *
 * `density` jumlah lubang melintasi sisi pendek kanvas, `size` besar lubang
 * dalam selnya, `spread` sebaran cahayanya: makin besar makin banyak lubang
 * yang menyala dan makin jauh halonya menjalar.
 */
const keyholes: PatternModule = {
	id: 'keyholes',
	name: 'Keyholes',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Lebih sedikit dan lebih besar supaya lingkaran-celahnya terbaca kecil.
	thumbParams: { density: 4, size: 1.05, spread: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);

		// Sel dari sisi pendek supaya motif sama besar di potret dan lanskap.
		// Lantai sel membatasi jumlah motif pada kanvas panorama ekstrem,
		// jadi elemen tetap jauh di bawah batas.
		const cell = Math.max(
			Math.min(width, height) / density,
			Math.sqrt((width * height) / (1.45 * 400))
		);
		const pitchY = cell * 1.45;
		const cols = Math.ceil(width / cell) + 1;
		const rows = Math.ceil(height / pitchY) + 1;
		// Jari-jari lingkaran lubang; dibatasi supaya pelatnya tak menabrak
		// baris di atas/bawahnya pada size terbesar.
		const radius = Math.min(cell * 0.36 * size, pitchY * 0.27);

		// Cahaya tembus diturunkan ke terang absolut dari hue tiap warna
		// palet: interior menyala pucat di kedua varian, inti nyaris putih.
		const lights = colors.map((color) => {
			const { c, h } = hexToOklch(color.slice(1));
			return {
				glow: `#${oklchToHex({ l: 0.93, c: Math.min(c, 0.06), h })}`,
				core: `#${oklchToHex({ l: 0.98, c: Math.min(c, 0.03), h })}`
			};
		});

		// Seed: geseran warna, fase selang-seling, lalu undian tetap per
		// lubang (urutan menyala, jitter, skala) di muka.
		const colorOffset = Math.floor(rng() * COLORS);
		const phase = rng() < 0.5 ? 0 : 1;
		interface Motif {
			cx: number;
			cy: number;
			r: number;
			color: number;
			roll: number;
			lit: boolean;
		}
		const motifs: Motif[] = [];
		for (let row = 0; row < rows; row++) {
			for (let col = -1; col < cols; col++) {
				const stagger = (row + phase) % 2 ? 0.5 : 0;
				motifs.push({
					cx: (col + stagger) * cell + (rng() - 0.5) * cell * 0.06,
					cy: row * pitchY + (rng() - 0.5) * cell * 0.04,
					r: radius * lerp(0.93, 1.07, rng()),
					color: (((col + row * 2 + colorOffset) % COLORS) + COLORS) % COLORS,
					roll: rng(),
					lit: false
				});
			}
		}
		// Yang menyala adalah undian terendah sebanyak fraksi spread, jadi
		// selalu ada yang menyala dan selalu ada yang gelap di seed mana pun.
		const litCount = clamp(
			Math.round(lerp(0.08, 0.65, spread) * motifs.length),
			1,
			motifs.length - 1
		);
		[...motifs]
			.sort((a, b) => a.roll - b.roll)
			.slice(0, litCount)
			.forEach((motif) => {
				motif.lit = true;
			});

		// Siluet lubang kunci: busur lingkaran mayor dari titik sambung kiri
		// ke kanan, lalu celah segitiga melebar turun ke alas datar.
		const keyhole = (cx: number, cy: number, r: number) => {
			const joinX = r * 0.4;
			const joinY = cy + r * Math.sqrt(1 - 0.4 * 0.4);
			const baseX = r * 0.64;
			const baseY = cy + r * 2.05;
			return (
				`M${num(cx - joinX)} ${num(joinY)}` +
				`A${num(r)} ${num(r)} 0 1 1 ${num(cx + joinX)} ${num(joinY)}` +
				`L${num(cx + baseX)} ${num(baseY)}L${num(cx - baseX)} ${num(baseY)}Z`
			);
		};
		// Pusat pelat oval: tengah vertikal siluet (atas cy-r, alas cy+2,05r).
		const plateCy = (motif: Motif) => motif.cy + motif.r * 0.525;

		let out = el('rect', { width, height, fill: background });

		// Gradien halo per warna palet, memudar ke tepi.
		let defs = '';
		for (let i = 0; i < COLORS; i++) {
			const stops =
				el('stop', { offset: '0%', 'stop-color': lights[i].glow, 'stop-opacity': 0.55 }) +
				el('stop', { offset: '55%', 'stop-color': lights[i].glow, 'stop-opacity': 0.22 }) +
				el('stop', { offset: '100%', 'stop-color': lights[i].glow, 'stop-opacity': 0 });
			defs += el('radialGradient', { id: `keyholes-glow-${i}` }, stops);
		}
		out += el('defs', {}, defs);

		// Halo digambar dulu supaya tak menutup lubang tetangganya;
		// spread melebarkan jalarannya.
		for (const motif of motifs) {
			if (!motif.lit) continue;
			const { cx, r } = motif;
			out += el('ellipse', {
				cx,
				cy: plateCy(motif),
				rx: r * 1.35 * lerp(1.25, 2.3, spread),
				ry: r * 1.85 * lerp(1.15, 1.9, spread),
				fill: `url(#keyholes-glow-${motif.color})`
			});
		}

		// Pelat escutcheon lalu siluetnya: pekat bila gelap, pucat menyala
		// berbingkai warna palet dengan inti terang bila bercahaya.
		for (const motif of motifs) {
			const { cx, cy, r } = motif;
			const color = colors[motif.color];
			out += el('ellipse', {
				cx,
				cy: plateCy(motif),
				rx: r * 1.35,
				ry: r * 1.85,
				fill: color,
				'fill-opacity': motif.lit ? 0.22 : 0.12,
				stroke: color,
				'stroke-width': Math.max(1, r * 0.07),
				'stroke-opacity': motif.lit ? 0.75 : 0.45
			});
			if (motif.lit) {
				out += el('path', {
					d: keyhole(cx, cy, r),
					fill: lights[motif.color].glow,
					stroke: color,
					'stroke-width': Math.max(1, r * 0.09),
					'stroke-linejoin': 'round'
				});
				out += el('path', {
					d: keyhole(cx, cy + r * 0.525 * 0.52, r * 0.48),
					fill: lights[motif.color].core,
					'fill-opacity': 0.85
				});
			} else {
				out += el('path', {
					d: keyhole(cx, cy, r),
					fill: color,
					stroke: color,
					'stroke-width': Math.max(1, r * 0.06),
					'stroke-linejoin': 'round'
				});
			}
		}
		return out;
	}
};

export default keyholes;
