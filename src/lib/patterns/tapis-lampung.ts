import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 7, step: 1, default: 5 };
const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 3 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.6, max: 1.8, step: 0.1, default: 1 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pts = (points: readonly (readonly [number, number])[]) =>
	points.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');

/** Luminansi relatif kasar, untuk memilah peran warna dari palet apa pun. */
function luminance(hex: string): number {
	const value = Number.parseInt(hex.slice(1), 16);
	const r = (value >> 16) & 255;
	const g = (value >> 8) & 255;
	const b = value & 255;
	return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

type BandKind = 'kapal' | 'flora' | 'rebung' | 'ketupat';
const BAND_WEIGHT: Record<BandKind, number> = {
	kapal: 1.75,
	flora: 1.15,
	rebung: 0.85,
	ketupat: 0.7
};

/**
 * Tapis Lampung: lajur-lajur horizontal sulaman benang emas di atas dasar
 * gelap. Lajur tengah selalu motif kapal berhaluan melengkung dengan
 * anjungan, layar, dan pohon di geladak; lajur lain bergilir antara sulur
 * flora berbunga, pucuk rebung, dan belah ketupat. Kesan sulaman cucuk
 * datang dari garis tepi berjahit putus-putus, bayangan timbul di bawah
 * motif, dan tekstur tenun halus pada dasarnya. Peran warna dipilah dari
 * luminansi palet: yang tergelap jadi dasar kain, yang terterang jadi
 * benang emasnya, jadi kontrasnya bertahan di palet mana pun.
 */
const tapisLampung: PatternModule = {
	id: 'tapis-lampung',
	name: 'Tapis Lampung',
	category: 'tiles-textiles',
	params: { layers: LAYERS, density: DENSITY, thickness: THICKNESS },
	// Lajur lebih sedikit dan benang lebih tebal supaya kapal terbaca kecil.
	thumbParams: { layers: 3, density: 2, thickness: 1.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const unit = Math.min(width, height);

		// Peran warna dari gelap ke terang: dasar, dasar selang, aksen,
		// benang kedua, benang utama.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const [ground, groundAlt, accent, threadAlt, thread] = sorted;
		// Dasar dipastikan gelap walau paletnya pastel: tindih hitam seperlunya.
		const shade = clamp((luminance(ground) - 0.16) * 0.95, 0.04, 0.52);
		const shadeAlt = clamp((luminance(groundAlt) - 0.2) * 0.9, 0.02, 0.46);

		// Seed: arah haluan kapal awal, giliran lajur pendamping, fase sulur,
		// geseran warna pucuk rebung, dan tukar aksen/benang kedua.
		const shipDir = rng() < 0.5 ? 1 : -1;
		const bandShift = Math.floor(rng() * 3);
		const vinePhase = rng() * Math.PI * 2;
		const rebungShift = rng() < 0.5 ? 0 : 1;
		const swapAccent = rng() < 0.5;
		const inkA = swapAccent ? threadAlt : accent;
		const inkB = swapAccent ? accent : threadAlt;

		// Pengulangan motif melintang mengikuti rasio kanvas, dibatasi supaya
		// rasio ekstrem memperbesar motif, bukan meledakkan jumlah elemen.
		const repeats = clamp(Math.round(density * (width / height) * 0.85), 1, 14);
		const threadW = Math.max(1.2, unit * 0.0075 * thickness);
		const stitch = `${num(threadW * 2.4)} ${num(threadW * 1.7)}`;

		// Susun lajur: kapal di tengah, sisanya bergilir flora/rebung/ketupat.
		const center = Math.floor((layers - 1) / 2);
		const companions: BandKind[] = ['flora', 'rebung', 'ketupat'];
		const kinds: BandKind[] = [];
		let companion = 0;
		for (let i = 0; i < layers; i++) {
			if (i === center) {
				kinds.push('kapal');
			} else {
				kinds.push(companions[(companion + bandShift) % companions.length]);
				companion++;
			}
		}
		const totalWeight = kinds.reduce((sum, kind) => sum + BAND_WEIGHT[kind], 0);

		let out = el('rect', { width, height, fill: background });

		const diamond = (cx: number, cy: number, hw: number, hh: number, fill: string) =>
			el('polygon', {
				points: pts([
					[cx, cy - hh],
					[cx + hw, cy],
					[cx, cy + hh],
					[cx - hw, cy]
				]),
				fill
			});

		/** Bunga melati: lima kelopak elips mengelilingi inti. */
		const flower = (cx: number, cy: number, r: number, petal: string, core: string) => {
			let s = '';
			for (let i = 0; i < 5; i++) {
				const angle = (i / 5) * 360 - 90;
				const rad = (angle * Math.PI) / 180;
				s += el('ellipse', {
					cx: cx + Math.cos(rad) * r * 0.58,
					cy: cy + Math.sin(rad) * r * 0.58,
					rx: r * 0.52,
					ry: r * 0.3,
					fill: petal,
					stroke: ground,
					'stroke-width': threadW * 0.55,
					'stroke-dasharray': stitch,
					transform: `rotate(${num(angle)} ${num(cx + Math.cos(rad) * r * 0.58)} ${num(cy + Math.sin(rad) * r * 0.58)})`
				});
			}
			s += el('circle', { cx, cy, r: r * 0.34, fill: core });
			s += el('circle', { cx, cy, r: r * 0.15, fill: ground });
			return s;
		};

		/** Daun runcing dari pangkal (x, y) ke arah sudut, panjang len. */
		const leaf = (x: number, y: number, angle: number, len: number, fill: string) => {
			const rad = (angle * Math.PI) / 180;
			const tipX = x + Math.cos(rad) * len;
			const tipY = y + Math.sin(rad) * len;
			const midX = x + Math.cos(rad) * len * 0.5;
			const midY = y + Math.sin(rad) * len * 0.5;
			const px = -Math.sin(rad) * len * 0.24;
			const py = Math.cos(rad) * len * 0.24;
			return el('path', {
				d:
					`M${num(x)} ${num(y)} Q${num(midX + px)} ${num(midY + py)} ${num(tipX)} ${num(tipY)}` +
					` Q${num(midX - px)} ${num(midY - py)} ${num(x)} ${num(y)} Z`,
				fill,
				stroke: ground,
				'stroke-width': threadW * 0.5,
				'stroke-dasharray': stitch
			});
		};

		/** Motif kapal dalam sel selebar cellW pada lajur (y, bandH). */
		const ship = (cx: number, y: number, bandH: number, cellW: number, dir: number) => {
			const motifH = Math.min(bandH * 0.88, cellW * 0.62);
			const top = y + (bandH - motifH) / 2;
			const shipW = Math.min(cellW * 0.9, motifH * 2.05);
			const X = (u: number) => cx + dir * u * (shipW / 2);
			const Y = (v: number) => top + v * motifH;
			let s = '';

			// Bintang-bintang kecil di langit lajur.
			for (const [u, v] of [
				[-0.86, 0.14],
				[0.02, 0.05],
				[0.88, 0.18]
			] as const) {
				s += diamond(X(u), Y(v), motifH * 0.035, motifH * 0.055, inkB);
			}

			// Bayangan timbul sulaman, digeser sedikit ke kanan-bawah.
			const hull =
				`M${num(X(-1))} ${num(Y(0.5))}` +
				` C${num(X(-0.9))} ${num(Y(0.74))} ${num(X(-0.52))} ${num(Y(0.9))} ${num(X(0))} ${num(Y(0.91))}` +
				` C${num(X(0.52))} ${num(Y(0.9))} ${num(X(0.9))} ${num(Y(0.72))} ${num(X(1))} ${num(Y(0.44))}` +
				` C${num(X(0.86))} ${num(Y(0.6))} ${num(X(0.52))} ${num(Y(0.66))} ${num(X(0))} ${num(Y(0.67))}` +
				` C${num(X(-0.52))} ${num(Y(0.66))} ${num(X(-0.86))} ${num(Y(0.6))} ${num(X(-1))} ${num(Y(0.5))} Z`;
			s += el('path', {
				d: hull,
				fill: '#000000',
				'fill-opacity': 0.35,
				transform: `translate(${num(threadW * 1.1)} ${num(threadW * 1.4)})`
			});

			// Tiang, layar segitiga, dan tali-temali berjahit.
			for (const [mastU, sailU, ink] of [
				[-0.58, -0.9, inkA],
				[0.5, 0.86, inkB]
			] as const) {
				s += el('path', {
					d: `M${num(X(mastU))} ${num(Y(0.64))} L${num(X(mastU))} ${num(Y(0.1))}`,
					fill: 'none',
					stroke: thread,
					'stroke-width': threadW * 1.15,
					'stroke-linecap': 'round'
				});
				s += el('polygon', {
					points: pts([
						[X(mastU), Y(0.14)],
						[X(sailU), Y(0.56)],
						[X(mastU), Y(0.56)]
					]),
					fill: ink,
					stroke: thread,
					'stroke-width': threadW * 0.8,
					'stroke-dasharray': stitch,
					'stroke-linejoin': 'round'
				});
				// Bendera kecil di puncak tiang, menghadap haluan.
				s += el('polygon', {
					points: pts([
						[X(mastU), Y(0.08)],
						[X(mastU + 0.16), Y(0.13)],
						[X(mastU), Y(0.18)]
					]),
					fill: thread
				});
				s += el('path', {
					d: `M${num(X(mastU))} ${num(Y(0.12))} L${num(X(sailU > mastU ? 0.98 : -0.98))} ${num(Y(0.5))}`,
					fill: 'none',
					stroke: threadAlt,
					'stroke-width': threadW * 0.55,
					'stroke-dasharray': stitch
				});
			}

			// Pohon di geladak belakang anjungan.
			const treeU = -0.36;
			s += el('path', {
				d: `M${num(X(treeU))} ${num(Y(0.66))} L${num(X(treeU))} ${num(Y(0.34))}`,
				fill: 'none',
				stroke: thread,
				'stroke-width': threadW
			});
			for (const angle of [-140, -40, -90]) {
				s += leaf(X(treeU), Y(0.36), dir > 0 ? angle : 180 - angle, motifH * 0.17, inkA);
			}

			// Anjungan: badan, atap bertingkat, pintu dan jendela.
			s += el('polygon', {
				points: pts([
					[X(-0.26), Y(0.66)],
					[X(-0.26), Y(0.4)],
					[X(0.24), Y(0.4)],
					[X(0.24), Y(0.66)]
				]),
				fill: inkA,
				stroke: thread,
				'stroke-width': threadW * 0.8,
				'stroke-dasharray': stitch
			});
			s += el('polygon', {
				points: pts([
					[X(-0.34), Y(0.42)],
					[X(-0.01), Y(0.24)],
					[X(0.32), Y(0.42)],
					[X(0.2), Y(0.42)],
					[X(-0.01), Y(0.32)],
					[X(-0.22), Y(0.42)]
				]),
				fill: thread,
				stroke: ground,
				'stroke-width': threadW * 0.6,
				'stroke-dasharray': stitch,
				'stroke-linejoin': 'round'
			});
			s += el('rect', {
				x: Math.min(X(-0.07), X(0.05)),
				y: Y(0.5),
				width: Math.abs(X(0.05) - X(-0.07)),
				height: motifH * 0.16,
				fill: ground
			});
			for (const u of [-0.17, 0.15]) {
				s += el('circle', { cx: X(u), cy: Y(0.5), r: motifH * 0.032, fill: thread });
			}
			// Dua sosok kecil di geladak.
			for (const u of [-0.44, 0.36]) {
				s += el('circle', { cx: X(u), cy: Y(0.51), r: motifH * 0.033, fill: thread });
				s += el('polygon', {
					points: pts([
						[X(u - 0.028), Y(0.66)],
						[X(u - 0.016), Y(0.55)],
						[X(u + 0.016), Y(0.55)],
						[X(u + 0.028), Y(0.66)]
					]),
					fill: inkB,
					stroke: thread,
					'stroke-width': threadW * 0.55,
					'stroke-dasharray': stitch
				});
			}

			// Lambung benang emas dengan garis hias dan tepi berjahit.
			s += el('path', {
				d: hull,
				fill: thread,
				stroke: inkA,
				'stroke-width': threadW * 0.9,
				'stroke-dasharray': stitch,
				'stroke-linejoin': 'round'
			});
			s += el('path', {
				d:
					`M${num(X(-0.88))} ${num(Y(0.62))}` +
					` C${num(X(-0.5))} ${num(Y(0.78))} ${num(X(0.5))} ${num(Y(0.78))} ${num(X(0.9))} ${num(Y(0.56))}`,
				fill: 'none',
				stroke: inkA,
				'stroke-width': threadW * 1.5
			});
			s += el('path', {
				d:
					`M${num(X(-0.8))} ${num(Y(0.7))}` +
					` C${num(X(-0.45))} ${num(Y(0.84))} ${num(X(0.45))} ${num(Y(0.84))} ${num(X(0.82))} ${num(Y(0.64))}`,
				fill: 'none',
				stroke: '#ffffff',
				'stroke-opacity': 0.35,
				'stroke-width': threadW * 0.7,
				'stroke-dasharray': stitch
			});
			// Gulungan haluan dan buritan.
			s += el('circle', {
				cx: X(0.96),
				cy: Y(0.42),
				r: motifH * 0.062,
				fill: 'none',
				stroke: thread,
				'stroke-width': threadW * 1.2
			});
			s += el('circle', {
				cx: X(-0.96),
				cy: Y(0.47),
				r: motifH * 0.05,
				fill: 'none',
				stroke: thread,
				'stroke-width': threadW * 1.1
			});
			s += flower(X(0), Y(0.76), motifH * 0.075, inkB, thread);

			// Ombak scallop di bawah lambung, dua baris berjahit.
			for (const [v, ink, offset] of [
				[0.95, threadAlt, 0],
				[1.0, inkA, 0.5]
			] as const) {
				const scallops = 7;
				const step = (shipW * 0.92) / scallops;
				let d = `M${num(cx - shipW * 0.46 + offset * step)} ${num(Y(v))}`;
				for (let i = 0; i < scallops; i++) {
					d += ` q${num(step / 2)} ${num(-motifH * 0.045)} ${num(step)} 0`;
				}
				s += el('path', {
					d,
					fill: 'none',
					stroke: ink,
					'stroke-width': threadW,
					'stroke-dasharray': stitch,
					'stroke-linecap': 'round'
				});
			}
			return s;
		};

		/** Lajur sulur flora: batang bergelombang, daun selang-seling, bunga. */
		const flora = (y: number, bandH: number) => {
			const cy = y + bandH / 2;
			const amp = Math.min(bandH * 0.18, unit * 0.07);
			const flowers = clamp(repeats * 2, 2, 20);
			const waveAt = (x: number) =>
				cy + Math.sin((x / width) * flowers * Math.PI + vinePhase) * amp;
			let s = '';
			let vine = '';
			const segments = 56;
			for (let i = 0; i <= segments; i++) {
				const x = (i / segments) * width;
				vine += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(waveAt(x))} `;
			}
			s += el('path', {
				d: vine,
				fill: 'none',
				stroke: '#000000',
				'stroke-opacity': 0.3,
				'stroke-width': threadW * 2.2,
				transform: `translate(0 ${num(threadW)})`
			});
			s += el('path', {
				d: vine,
				fill: 'none',
				stroke: thread,
				'stroke-width': threadW * 1.4,
				'stroke-dasharray': stitch,
				'stroke-linecap': 'round'
			});
			const leafCount = clamp(flowers * 3, 6, 54);
			const leafLen =
				Math.min(bandH * 0.36, Math.max((width / leafCount) * 1.5, bandH * 0.24)) *
				(0.8 + thickness * 0.2);
			for (let i = 0; i < leafCount; i++) {
				const x = ((i + 0.5) / leafCount) * width;
				const up = i % 2 === 0;
				s += leaf(x, waveAt(x), up ? -42 : 42, leafLen, i % 3 === 0 ? inkB : inkA);
			}
			const flowerR = Math.min(bandH * 0.3, (width / flowers) * 0.34);
			for (let i = 0; i < flowers; i++) {
				const x = ((i + 0.5) / flowers) * width;
				const jitter = (rng() - 0.5) * bandH * 0.08;
				s += flower(
					x,
					waveAt(x) + jitter,
					flowerR,
					i % 2 === 0 ? thread : inkB,
					i % 2 === 0 ? inkA : thread
				);
			}
			return s;
		};

		/** Lajur pucuk rebung: segitiga berlapis segaris. */
		const rebung = (y: number, bandH: number) => {
			const count = clamp(Math.round((width / Math.max(28, bandH * 0.62)) * (density / 3)), 6, 56);
			const cellW = width / count;
			const h = Math.min(bandH * 0.78, cellW * 1.5);
			const baseY = y + (bandH + h) / 2;
			const tipY = baseY - h;
			let s = el('path', {
				d: `M0 ${num(baseY)} L${num(width)} ${num(baseY)}`,
				fill: 'none',
				stroke: thread,
				'stroke-width': threadW * 1.2,
				'stroke-dasharray': stitch
			});
			for (let i = 0; i < count; i++) {
				const cx = (i + 0.5) * cellW;
				const hw = cellW * 0.44;
				const ink = (i + rebungShift) % 2 === 0 ? thread : inkB;
				s += el('polygon', {
					points: pts([
						[cx - hw, baseY],
						[cx + hw, baseY],
						[cx, tipY]
					]),
					fill: ink,
					stroke: ground,
					'stroke-width': threadW * 0.6,
					'stroke-dasharray': stitch,
					'stroke-linejoin': 'round'
				});
				s += el('polygon', {
					points: pts([
						[cx - hw * 0.58, baseY + (tipY - baseY) * 0.14],
						[cx + hw * 0.58, baseY + (tipY - baseY) * 0.14],
						[cx, baseY + (tipY - baseY) * 0.72]
					]),
					fill: (i + rebungShift) % 2 === 0 ? inkA : groundAlt
				});
				s += diamond(
					cx,
					baseY + (tipY - baseY) * 0.34,
					hw * 0.2,
					h * 0.13,
					(i + rebungShift) % 2 === 0 ? thread : inkB
				);
			}
			return s;
		};

		/** Lajur belah ketupat bersarang dengan titik-titik di antaranya. */
		const ketupat = (y: number, bandH: number) => {
			const count = clamp(Math.round((width / Math.max(30, bandH * 0.8)) * (density / 3)), 5, 52);
			const cellW = width / count;
			const cy = y + bandH / 2;
			const hh = Math.min(bandH * 0.4, cellW * 0.62);
			const hw = Math.min(cellW * 0.42, hh * 1.25);
			let s = '';
			for (let i = 0; i < count; i++) {
				const cx = (i + 0.5) * cellW;
				s += diamond(cx, cy, hw, hh, i % 2 === 0 ? thread : inkB);
				s += diamond(cx, cy, hw * 0.64, hh * 0.64, i % 2 === 0 ? inkA : groundAlt);
				s += diamond(cx, cy, hw * 0.3, hh * 0.3, thread);
				if (i < count - 1) {
					s += el('circle', {
						cx: cx + cellW / 2,
						cy,
						r: Math.max(1.4, hh * 0.13),
						fill: inkB
					});
				}
			}
			return s;
		};

		// Tekstur tenun dasar: garis mendatar sangat halus, satu path saja.
		const weaveSpacing = Math.max(clamp(unit / 72, 6, 18), height / 170);
		let weave = '';
		for (let y = weaveSpacing / 2; y < height; y += weaveSpacing) {
			weave += `M0 ${num(y)}h${num(width)}`;
		}

		let y = 0;
		for (let band = 0; band < layers; band++) {
			const kind = kinds[band];
			const bandH = (BAND_WEIGHT[kind] / totalWeight) * height;
			const alt = band % 2 === 1;
			out += el('rect', { x: 0, y, width, height: bandH, fill: alt ? groundAlt : ground });
			out += el('rect', {
				x: 0,
				y,
				width,
				height: bandH,
				fill: '#000000',
				'fill-opacity': alt ? shadeAlt : shade
			});

			if (kind === 'kapal') {
				const cellW = width / repeats;
				for (let i = 0; i < repeats; i++) {
					const dir = i % 2 === 0 ? shipDir : -shipDir;
					out += ship((i + 0.5) * cellW, y, bandH, cellW, dir);
				}
			} else if (kind === 'flora') {
				out += flora(y, bandH);
			} else if (kind === 'rebung') {
				out += rebung(y, bandH);
			} else {
				out += ketupat(y, bandH);
			}

			// Pembatas lajur: garis benang ganda dengan jahitan di tengahnya.
			if (band < layers - 1) {
				const dividerY = y + bandH;
				const gap = Math.max(2.5, threadW * 2.2);
				out += el('rect', {
					x: 0,
					y: dividerY - gap / 2,
					width,
					height: gap,
					fill: background
				});
				for (const dy of [-gap * 0.85, gap * 0.85]) {
					out += el('path', {
						d: `M0 ${num(dividerY + dy)} L${num(width)} ${num(dividerY + dy)}`,
						fill: 'none',
						stroke: thread,
						'stroke-width': threadW * 1.1
					});
				}
				out += el('path', {
					d: `M0 ${num(dividerY)} L${num(width)} ${num(dividerY)}`,
					fill: 'none',
					stroke: inkA,
					'stroke-width': threadW,
					'stroke-dasharray': stitch
				});
			}
			y += bandH;
		}

		// Tekstur tenun di atas dasar tetapi di bawah kesan akhir; opacity
		// sangat rendah supaya motif tetap yang terbaca.
		out += el('path', {
			d: weave,
			fill: 'none',
			stroke: '#ffffff',
			'stroke-opacity': 0.05,
			'stroke-width': 1
		});

		// Tepi kain: bingkai benang ganda mengelilingi seluruh lajur.
		const frame = Math.max(3, unit * 0.012);
		out += el('rect', {
			x: frame,
			y: frame,
			width: width - frame * 2,
			height: height - frame * 2,
			fill: 'none',
			stroke: thread,
			'stroke-width': threadW * 1.3
		});
		out += el('rect', {
			x: frame * 2.1,
			y: frame * 2.1,
			width: width - frame * 4.2,
			height: height - frame * 4.2,
			fill: 'none',
			stroke: inkA,
			'stroke-width': threadW * 0.8,
			'stroke-dasharray': stitch
		});

		return out;
	}
};

export default tapisLampung;
