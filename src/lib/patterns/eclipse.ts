import { hexToOklch } from '../engine/color';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 0.7, step: 0.01, default: 0.42 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.15, max: 1, step: 0.05, default: 0.55 };

const COLORS = 4;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Gerhana matahari total: cakram bulan gelap, korona cahaya halus yang
 * berdenyut dalam lobus-lobus lunak (bukan ledakan garis radial), dan
 * cincin berlian yang menyala di satu titik tepi cakram.
 */
const eclipse: PatternModule = {
	id: 'eclipse',
	name: 'Eclipse',
	category: 'sky-weather',
	params: { size: SIZE, softness: SOFTNESS, spread: SPREAD },
	// Cakram dan korona lebih besar di thumbnail supaya gerhananya terbaca kecil.
	thumbParams: { size: 0.52, spread: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const softness = Number(params.softness);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);

		// Urutkan warna menurut terang: cakram selalu yang tergelap dan korona
		// yang terterang, apa pun urutan slot paletnya.
		const sorted = [...colors].sort((a, b) => hexToOklch(a.slice(1)).l - hexToOklch(b.slice(1)).l);
		const [disc, accent, star, corona] = sorted;

		// Seed diambil semua di awal dengan jumlah tetap, supaya mengubah
		// parameter tidak mengocok ulang komposisinya.
		const cx = width / 2 + (rng() - 0.5) * width * 0.08;
		const cy = height / 2 + (rng() - 0.5) * height * 0.08;
		const diamondAngle = lerp(-2.4, -0.5, rng());
		const phases = [rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2];
		const prominences = Array.from({ length: 3 }, () => ({
			angle: rng() * Math.PI * 2,
			radius: lerp(0.025, 0.05, rng())
		}));
		const stars = Array.from({ length: 90 }, () => ({
			x: rng() * width,
			y: rng() * height,
			r: unit * lerp(0.0012, 0.0032, rng()),
			twinkle: rng()
		}));

		const radius = (size * unit) / 2;
		// Jangkauan korona dari tepi cakram; dibatasi supaya tidak menelan kanvas.
		const outer = Math.min(radius * (1.25 + spread * 1.15), unit * 0.68);

		let out = el('rect', { width, height, fill: background });

		// Langit menggelap di sekitar gerhana: lingkaran gelap tembus pandang
		// bertumpuk, makin pekat ke arah cakram. Softness melebarkan dan
		// melembutkan tepinya.
		const haloLayers = 18;
		const haloOuter = outer * lerp(1.25, 1.7, softness);
		for (let i = 0; i < haloLayers; i++) {
			const t = i / (haloLayers - 1);
			out += el('circle', {
				cx,
				cy,
				r: lerp(haloOuter, outer * 0.92, t),
				fill: disc,
				'fill-opacity': lerp(0.055, 0.028, softness)
			});
		}

		// Bintang muncul di langit yang menggelap, memudar dekat korona.
		for (const s of stars) {
			const dist = Math.hypot(s.x - cx, s.y - cy);
			if (dist < radius * 1.08) continue;
			const fade = clamp((dist - radius) / (outer - radius), 0, 1);
			out += el('circle', {
				cx: s.x,
				cy: s.y,
				r: s.r,
				fill: s.twinkle < 0.25 ? accent : star,
				'fill-opacity': lerp(0.15, 0.85, fade) * lerp(0.5, 1, s.twinkle)
			});
		}

		// Korona: lapisan-lapisan bentuk tertutup bergelombang sinus yang
		// menumpuk makin terang ke tepi cakram, jadi cahayanya berdenyut
		// dalam lobus lunak. Lapisan luar memakai warna aksen, dalam korona.
		const coronaLayers = 26;
		const points = 72;
		const wobbleAmp = lerp(0.1, 0.035, softness);
		for (let i = 0; i < coronaLayers; i++) {
			const t = i / (coronaLayers - 1);
			const base = lerp(outer, radius * 1.01, t ** 1.15);
			const amp = wobbleAmp * lerp(1, 0.35, t);
			let d = '';
			for (let j = 0; j < points; j++) {
				const theta = (j / points) * Math.PI * 2;
				const wobble =
					0.55 * Math.sin(3 * theta + phases[0]) +
					0.3 * Math.sin(5 * theta + phases[1]) +
					0.15 * Math.sin(8 * theta + phases[2]);
				const r = base * (1 + amp * wobble);
				const x = cx + Math.cos(theta) * r;
				const y = cy + Math.sin(theta) * r;
				d += `${j === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
			}
			d += 'Z';
			out += el('path', {
				d,
				fill: t < 0.45 ? accent : corona,
				'fill-opacity': lerp(0.012, lerp(0.2, 0.1, softness), t ** lerp(2.2, 0.8, softness))
			});
		}

		// Prominensa: tonjolan aksen kecil di tepi, separuhnya tertutup cakram.
		for (const p of prominences) {
			out += el('circle', {
				cx: cx + Math.cos(p.angle) * radius * 0.99,
				cy: cy + Math.sin(p.angle) * radius * 0.99,
				r: radius * p.radius,
				fill: accent,
				'fill-opacity': 0.8
			});
		}

		// Cakram bulan gelap menutup pusat korona.
		out += el('circle', { cx, cy, r: radius, fill: disc });

		// Rim terang di sekeliling cakram plus cincin aksen tipis di luarnya;
		// softness menebalkan dan meredupkan rimnya.
		out += el('circle', {
			cx,
			cy,
			r: radius * 1.035,
			fill: 'none',
			stroke: accent,
			'stroke-width': Math.max(1, radius * 0.008),
			'stroke-opacity': 0.35
		});
		out += el('circle', {
			cx,
			cy,
			r: radius,
			fill: 'none',
			stroke: corona,
			'stroke-width': radius * lerp(0.012, 0.05, softness),
			'stroke-opacity': lerp(0.95, 0.65, softness)
		});

		// Cincin berlian: satu titik cahaya terakhir di tepi cakram, dengan
		// halo bertumpuk dan kilau empat ujung searah garis singgung tepi.
		const dx = cx + Math.cos(diamondAngle) * radius;
		const dy = cy + Math.sin(diamondAngle) * radius;
		for (const [r, opacity] of [
			[0.17, 0.16],
			[0.1, 0.3],
			[0.05, 0.55]
		] as const) {
			out += el('circle', { cx: dx, cy: dy, r: radius * r, fill: corona, 'fill-opacity': opacity });
		}
		const tangent = diamondAngle + Math.PI / 2;
		const sparkle = (length: number, waist: number, fill: string, opacity: number) => {
			let d = '';
			for (let j = 0; j < 8; j++) {
				const theta = tangent + (j / 8) * Math.PI * 2;
				const along = j % 2 === 0 ? (j % 4 === 0 ? length : length * 0.72) : waist;
				const x = dx + Math.cos(theta) * along;
				const y = dy + Math.sin(theta) * along;
				d += `${j === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
			}
			return el('path', { d: `${d}Z`, fill, 'fill-opacity': opacity });
		};
		out += sparkle(radius * 0.34, radius * 0.035, corona, 0.9);
		out += sparkle(radius * 0.2, radius * 0.02, star, 0.9);
		out += el('circle', { cx: dx, cy: dy, r: radius * 0.024, fill: corona });

		return out;
	}
};

export default eclipse;
