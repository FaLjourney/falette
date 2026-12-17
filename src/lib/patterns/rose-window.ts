import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 5, step: 1, default: 3 };
// Genap saja supaya kelopak berhadapan simetris seperti jendela aslinya.
const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 24, step: 2, default: 12 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Garis timah selalu gelap; di latar gelap dinaikkan sedikit agar bingkai terbaca. */
function leadColor(background: string): string {
	const r = parseInt(background.slice(1, 3), 16);
	const g = parseInt(background.slice(3, 5), 16);
	const b = parseInt(background.slice(5, 7), 16);
	const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
	return luminance > 0.45 ? '#1b1c20' : '#34373f';
}

/** Stained-glass rose window: radial petals and glass rings split by bold dark lead. */
const roseWindow: PatternModule = {
	id: 'rose-window',
	name: 'Rose Window',
	category: 'geometry',
	params: { layers: LAYERS, density: DENSITY, thickness: THICKNESS },
	// Kelopak lebih sedikit dan timah lebih tebal supaya terbaca di thumbnail.
	thumbParams: { layers: 3, density: 8, thickness: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const density = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const cx = width / 2;
		const cy = height / 2;
		const radius = Math.min(width, height) * 0.46;
		// Thickness mengendalikan lebar garis timah di semua sambungan kaca.
		const lead = Math.max(1, radius * (0.004 + 0.036 * thickness));
		const leadFill = leadColor(background);
		const sector = (Math.PI * 2) / density;

		// Seed: putaran jendela, geseran warna, kelengkungan kelopak, motif pusat.
		const rotation = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		const bow = 0.8 + rng() * 0.18;
		const centreKind = Math.floor(rng() * 3);
		const color = (ring: number, i: number, shift: number) =>
			colors[(colorOffset + ring + (i % 2) * 2 + shift) % COLORS];
		const point = (r: number, angle: number): [number, number] => [
			cx + Math.cos(angle) * r,
			cy + Math.sin(angle) * r
		];
		const at = (r: number, angle: number) => {
			const [x, y] = point(r, angle);
			return `${num(x)} ${num(y)}`;
		};

		let out = el('rect', { width, height, fill: background });

		// Sambungan batu di luar jendela: garis radial dan busur sepusat yang
		// samar, mengikat lingkaran ke bidang wallpaper tanpa pusat kedua.
		const corner = Math.hypot(cx, cy);
		for (let i = 0; i < density; i += 2) {
			const angle = rotation + i * sector;
			const [x1, y1] = point(radius * 1.03, angle);
			const [x2, y2] = point(corner, angle);
			out += el('line', {
				x1,
				y1,
				x2,
				y2,
				stroke: leadFill,
				'stroke-width': lead * 0.6,
				opacity: 0.16
			});
		}
		for (const scale of [1.24, 1.54, 1.9]) {
			if (radius * scale > corner) break;
			out += el('circle', {
				cx,
				cy,
				r: radius * scale,
				fill: 'none',
				stroke: leadFill,
				'stroke-width': lead * 0.6,
				opacity: 0.14
			});
		}

		// Cakram timah menjadi alas: semua celah antar kaca menampakkan warna ini.
		out += el('circle', { cx, cy, r: radius, fill: leadFill });

		const medallion = radius * 0.17;
		const glassOuter = radius * 0.93;
		const band = (glassOuter - medallion) / layers;

		for (let ring = 0; ring < layers; ring++) {
			const ri = medallion + ring * band;
			const ro = ri + band;
			const rMid = (ri + ro) / 2;
			// Cincin bergantian digeser setengah sektor, seperti tracery asli.
			const offset = rotation + (ring % 2) * (sector / 2);
			const outermost = ring === layers - 1;

			for (let i = 0; i < density; i++) {
				const mid = offset + i * sector;
				if (outermost) {
					// Cincin terluar: oculi bundar dengan titik tengah kontras,
					// diselingi belah ketupat kecil di antara dua oculi.
					const spacing = 2 * Math.PI * rMid * (1 / density);
					const eye = Math.max(1, Math.min(band / 2, spacing / 2) - lead * 0.75);
					const [ex, ey] = point(rMid, mid);
					out += el('circle', { cx: ex, cy: ey, r: eye, fill: color(ring, i, 0) });
					out += el('circle', {
						cx: ex,
						cy: ey,
						r: Math.max(0.75, eye * 0.38),
						fill: color(ring, i, 1)
					});
					const jewel = Math.min(band, spacing) * 0.16;
					const between = mid + sector / 2;
					const d =
						`M${at(rMid + jewel, between)} L${at(rMid, between + jewel / rMid)} ` +
						`L${at(rMid - jewel, between)} L${at(rMid, between - jewel / rMid)} Z`;
					out += el('path', { d, fill: color(ring, i, 3) });
					continue;
				}

				// Panel kaca cincin: sektor anulus yang disisihkan dari timah
				// di keempat sisinya, lalu kelopak runcing di dalamnya.
				const inset = Math.min(sector * 0.22, (lead * 0.55) / Math.max(ri, 1));
				const a0 = mid - sector / 2 + inset;
				const a1 = mid + sector / 2 - inset;
				const paneIn = ri + lead / 2;
				const paneOut = ro - lead / 2;
				const pane =
					`M${at(paneIn, a0)} L${at(paneOut, a0)} ` +
					`A${num(paneOut)} ${num(paneOut)} 0 0 1 ${at(paneOut, a1)} ` +
					`L${at(paneIn, a1)} ` +
					`A${num(paneIn)} ${num(paneIn)} 0 0 0 ${at(paneIn, a0)} Z`;
				out += el('path', { d: pane, fill: color(ring, i, 0) });

				const tipIn = ri + lead * 0.95;
				const tipOut = ro - lead * 0.95;
				const halfWidth = (sector / 2) * bow;
				const petal =
					`M${at(tipIn, mid)} ` +
					`Q${at(rMid, mid + halfWidth)} ${at(tipOut, mid)} ` +
					`Q${at(rMid, mid - halfWidth)} ${at(tipIn, mid)} Z`;
				out += el('path', { d: petal, fill: color(ring, i, 1) });

				// Titik permata di tengah kelopak, sewarna panel di belakangnya.
				const [jx, jy] = point(rMid, mid);
				out += el('circle', {
					cx: jx,
					cy: jy,
					r: Math.max(0.75, Math.min(lead * 0.55, band * 0.09)),
					fill: color(ring, i, 0)
				});
			}
		}

		// Bingkai luar berwarna menegaskan siluet jendela di latar gelap.
		out += el('circle', {
			cx,
			cy,
			r: radius - lead * 0.45,
			fill: 'none',
			stroke: colors[colorOffset % COLORS],
			'stroke-width': lead * 0.9
		});

		// Medalion pusat: satu-satunya pusat arsitektural, motifnya dari seed.
		out += el('circle', {
			cx,
			cy,
			r: medallion - lead * 0.6,
			fill: colors[(colorOffset + 2) % COLORS]
		});
		const motifR = (medallion - lead) * 0.8;
		const motifFill = colors[(colorOffset + 4) % COLORS];
		if (centreKind === 0) {
			const points = clamp(Math.round(density / 2), 6, 12);
			let d = '';
			for (let i = 0; i < points * 2; i++) {
				const r = i % 2 === 0 ? motifR : motifR * 0.45;
				d += `${i === 0 ? 'M' : 'L'}${at(r, rotation + (i * Math.PI) / points)}`;
			}
			out += el('path', { d: `${d}Z`, fill: motifFill });
		} else if (centreKind === 1) {
			const petals = clamp(Math.round(density / 2), 6, 12);
			for (let i = 0; i < petals; i++) {
				const mid = rotation + (i * Math.PI * 2) / petals;
				const halfWidth = (Math.PI / petals) * 0.85;
				const d =
					`M${at(motifR * 0.18, mid)} ` +
					`Q${at(motifR * 0.62, mid + halfWidth)} ${at(motifR, mid)} ` +
					`Q${at(motifR * 0.62, mid - halfWidth)} ${at(motifR * 0.18, mid)} Z`;
				out += el('path', { d, fill: motifFill });
			}
		} else {
			const d =
				`M${at(motifR, rotation)} L${at(motifR, rotation + Math.PI / 2)} ` +
				`L${at(motifR, rotation + Math.PI)} L${at(motifR, rotation + (3 * Math.PI) / 2)} Z`;
			out += el('path', { d, fill: motifFill });
			out += el('circle', {
				cx,
				cy,
				r: motifR * 0.52,
				fill: 'none',
				stroke: colors[(colorOffset + 1) % COLORS],
				'stroke-width': Math.max(1, lead * 0.7)
			});
		}
		out += el('circle', {
			cx,
			cy,
			r: Math.max(1, medallion * 0.17),
			fill: colors[(colorOffset + 1) % COLORS],
			stroke: leadFill,
			'stroke-width': Math.max(0.75, lead * 0.45)
		});
		return out;
	}
};

export default roseWindow;
