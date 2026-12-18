import { hexToOklch, oklchToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 16, max: 64, step: 2, default: 36 };
const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1.45, step: 0.05, default: 1 };
const ANGLE: NumberParamDef = { type: 'number', min: -90, max: 90, step: 5, default: -35 };

const COLORS = 4;
const MAX_TRACKS = 6;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Warna turunan palet pada terang dan kejenuhan tertentu, hue dipertahankan. */
function tone(hex: string, lightness: number, chromaScale: number): string {
	const { c, h } = hexToOklch(hex.slice(1));
	return `#${oklchToHex({ l: lightness, c: c * chromaScale, h })}`;
}

/**
 * Piringan hitam dari atas: satu alur spiral kontinu yang rapat dengan celah
 * antar-track, label tengah berwarna, dan kilau cahaya menyapu satu sisi.
 * Beda dari Circles/Ripple: alurnya spiral sungguhan, bukan cincin terpisah.
 */
const vinylGrooves: PatternModule = {
	id: 'vinyl-grooves',
	name: 'Vinyl Grooves',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, angle: ANGLE },
	// Alur lebih renggang dan cakram lebih besar supaya spiral terbaca kecil.
	thumbParams: { density: 18, size: 1.08, angle: -35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const turns = Number(params.density);
		const angle = (Number(params.angle) * Math.PI) / 180;

		// Seed: posisi cakram, fase awal alur, arah kilau, dan pembagian track.
		// Jumlah tarikan tetap supaya mengubah parameter tidak mengacak ulang
		// komposisi; bobot track selalu ditarik sebanyak MAX_TRACKS.
		const cx = width * lerp(0.465, 0.535, rng());
		const cy = height * lerp(0.445, 0.535, rng());
		const sizeJitter = lerp(0.97, 1.03, rng());
		const phase = rng() * Math.PI * 2;
		const shineJitter = lerp(-0.3, 0.3, rng());
		const trackCount = 4 + Math.floor(rng() * 3);
		const weights = Array.from({ length: MAX_TRACKS }, () => lerp(0.65, 1.35, rng()));

		const unit = Math.min(width, height);
		const radius = unit * 0.46 * Number(params.size) * sizeJitter;
		const labelR = radius * 0.34;

		// Cakram selalu gelap seperti vinil, hue-nya dari palet; di latar gelap
		// ia lebih gelap dari latar dan ditegaskan rim serta alurnya.
		const bgLight = hexToOklch(background.slice(1)).l > 0.5;
		const discL = bgLight ? 0.2 : 0.145;
		const disc = tone(colors[0], discL, 0.55);
		const groove = tone(colors[0], discL + 0.21, 0.7);
		// Label memakai warna paling jenuh di antara slot aksen supaya terbaca.
		const accents = [colors[1], colors[2], colors[3]];
		const label =
			accents.reduce((best, color) =>
				hexToOklch(color.slice(1)).c > hexToOklch(best.slice(1)).c ? color : best
			) ?? colors[1];
		const accent = accents.find((color) => color !== label) ?? colors[2];
		const shine = tone(colors[3], 0.93, 0.3);

		const polar = (r: number, a: number): [number, number] => [
			cx + r * Math.cos(a),
			cy + r * Math.sin(a)
		];
		const arc = (r: number, a0: number, a1: number) => {
			const [x0, y0] = polar(r, a0);
			const [x1, y1] = polar(r, a1);
			const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
			const sweep = a1 > a0 ? 1 : 0;
			return `M${num(x0)} ${num(y0)} A${num(r)} ${num(r)} 0 ${large} ${sweep} ${num(x1)} ${num(y1)}`;
		};

		// Kilau satu sisi: sektor annular searah sudut, memudar di kedua tepinya.
		const shineAngle = angle + shineJitter;
		const shineHalf = 0.66;
		const shineMidR = radius * 0.68;
		const [gx0, gy0] = polar(shineMidR, shineAngle - shineHalf);
		const [gx1, gy1] = polar(shineMidR, shineAngle + shineHalf);
		const stops: [number, number][] = [
			[0, 0],
			[0.32, 0.1],
			[0.5, 0.3],
			[0.68, 0.1],
			[1, 0]
		];
		const gradient = el(
			'linearGradient',
			{
				id: 'vinyl-grooves-shine',
				gradientUnits: 'userSpaceOnUse',
				x1: gx0,
				y1: gy0,
				x2: gx1,
				y2: gy1
			},
			stops
				.map(([offset, opacity]) =>
					el('stop', { offset, 'stop-color': shine, 'stop-opacity': opacity })
				)
				.join('')
		);

		let out = el('rect', { width, height, fill: background });
		out += el('defs', {}, gradient);
		out += el('circle', { cx, cy, r: radius, fill: disc });
		// Rim tipis mengelilingi cakram, lalu ring lead-in di tepi alur.
		out += el('circle', {
			cx,
			cy,
			r: radius * 0.995,
			fill: 'none',
			stroke: groove,
			'stroke-width': Math.max(0.75, radius * 0.006),
			'stroke-opacity': 0.65
		});

		// Satu spiral Archimedean dari luar ke dalam. Celah antar-track hanya
		// mengangkat pena: fase sudut dan jari-jari berlanjut persis seperti
		// alur aslinya, jadi ini tetap satu spiral, bukan cincin-cincin lepas.
		const grooveOuter = radius * 0.955;
		const grooveInner = labelR * 1.22;
		const span = grooveOuter - grooveInner;
		const pitch = span / turns;
		const gap = Math.min(pitch * 1.6, span * 0.035);
		const trackSpan = span - gap * (trackCount - 1);
		const used = weights.slice(0, trackCount);
		const totalWeight = used.reduce((sum, w) => sum + w, 0);
		const theta0 = phase + angle * 0.5;
		let rStart = grooveOuter;
		let tStart = 0;
		for (let track = 0; track < trackCount; track++) {
			const trackRadial = (trackSpan * used[track]) / totalWeight;
			const trackTurns = trackRadial / pitch;
			const steps = Math.max(2, Math.ceil(trackTurns * 2));
			const dt = trackTurns / steps;
			const pointAt = (t: number) => polar(rStart - pitch * (t - tStart), theta0 + t * Math.PI * 2);
			const [sx, sy] = pointAt(tStart);
			let d = `M${num(sx)} ${num(sy)}`;
			for (let s = 1; s <= steps; s++) {
				const t = tStart + dt * s;
				const [x, y] = pointAt(t);
				const rMid = rStart - pitch * (t - dt / 2 - tStart);
				d += ` A${num(rMid)} ${num(rMid)} 0 0 1 ${num(x)} ${num(y)}`;
			}
			out += el('path', {
				d,
				fill: 'none',
				stroke: groove,
				'stroke-width': Math.max(0.5, pitch * 0.42),
				'stroke-linecap': 'round',
				'stroke-opacity': track % 2 === 0 ? 0.55 : 0.42
			});
			rStart -= trackRadial + gap;
			tStart += trackTurns + gap / pitch;
		}
		// Ring run-out halus antara alur terdalam dan label.
		out += el('circle', {
			cx,
			cy,
			r: labelR * 1.1,
			fill: 'none',
			stroke: groove,
			'stroke-width': Math.max(0.5, radius * 0.005),
			'stroke-opacity': 0.4
		});

		// Sektor kilau di atas alur, berhenti di label; busur rim yang tertimpa
		// cahaya di sisi yang sama menegaskan sapuannya.
		const sectorOuter = radius * 0.99;
		const sectorInner = labelR * 0.98;
		const [ox0, oy0] = polar(sectorOuter, shineAngle - shineHalf);
		const [ox1, oy1] = polar(sectorOuter, shineAngle + shineHalf);
		const [ix1, iy1] = polar(sectorInner, shineAngle + shineHalf);
		const [ix0, iy0] = polar(sectorInner, shineAngle - shineHalf);
		const sector =
			`M${num(ox0)} ${num(oy0)} ` +
			`A${num(sectorOuter)} ${num(sectorOuter)} 0 0 1 ${num(ox1)} ${num(oy1)} ` +
			`L${num(ix1)} ${num(iy1)} ` +
			`A${num(sectorInner)} ${num(sectorInner)} 0 0 0 ${num(ix0)} ${num(iy0)} Z`;
		out += el('path', { d: sector, fill: 'url(#vinyl-grooves-shine)' });
		out += el('path', {
			d: arc(radius * 0.985, shineAngle - 0.95, shineAngle + 0.95),
			fill: 'none',
			stroke: shine,
			'stroke-width': Math.max(0.75, radius * 0.009),
			'stroke-linecap': 'round',
			'stroke-opacity': 0.55
		});

		// Label tengah: bidang warna, dua ring, tanda busur yang ikut berputar
		// dengan parameter sudut, dan lubang spindle tembus ke latar.
		out += el('circle', { cx, cy, r: labelR, fill: label });
		out += el('circle', {
			cx,
			cy,
			r: labelR * 0.84,
			fill: 'none',
			stroke: background,
			'stroke-width': Math.max(0.5, labelR * 0.02),
			'stroke-opacity': 0.4
		});
		out += el('circle', {
			cx,
			cy,
			r: labelR * 0.5,
			fill: 'none',
			stroke: accent,
			'stroke-width': Math.max(0.5, labelR * 0.025),
			'stroke-opacity': 0.65
		});
		const markAngle = angle + Math.PI * 0.8;
		out += el('path', {
			d: arc(labelR * 0.68, markAngle - 0.5, markAngle + 0.5),
			fill: 'none',
			stroke: accent,
			'stroke-width': Math.max(1, labelR * 0.09),
			'stroke-linecap': 'round'
		});
		const [dotX, dotY] = polar(labelR * 0.68, markAngle + Math.PI);
		out += el('circle', { cx: dotX, cy: dotY, r: Math.max(1, labelR * 0.055), fill: accent });
		out += el('circle', {
			cx,
			cy,
			r: Math.max(2.5, radius * 0.04),
			fill: background,
			stroke: disc,
			'stroke-width': Math.max(0.75, radius * 0.01)
		});
		return out;
	}
};

export default vinylGrooves;
