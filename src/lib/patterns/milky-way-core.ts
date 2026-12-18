import { gamutMap, hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const ANGLE: NumberParamDef = { type: 'number', min: -60, max: 60, step: 1, default: -32 };
const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 10, step: 1, default: 6 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Diagonal galactic band: a dense star cluster along a tilted axis, a
 * brighter bulging core near the middle, and dark dust lanes (drawn in the
 * background colour) cutting a rift through the glow.
 */
const milkyWayCore: PatternModule = {
	id: 'milky-way-core',
	name: 'Milky Way Core',
	category: 'sky-weather',
	params: { angle: ANGLE, density: DENSITY, softness: SOFTNESS },
	// Di thumbnail pita diperlebar lewat softness dan bintang dikurangi
	// sedikit supaya diagonalnya terbaca, bukan jadi bintik-bintik acak.
	thumbParams: { density: 5, softness: 0.75 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const angle = Number(params.angle);
		const density = Math.round(Number(params.density));
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		const diag = Math.hypot(width, height);
		const cx = width / 2;
		const cy = height / 2;
		// Sumbu pita: (dx, dy) searah pita, (px, py) tegak lurusnya.
		// Koordinat pita: s sepanjang sumbu, t jarak dari garis tengah.
		const theta = (angle * Math.PI) / 180;
		const dx = Math.cos(theta);
		const dy = Math.sin(theta);
		const px = -dy;
		const py = dx;
		const halfWidth = unit * 0.17;
		// Jumlah bintang mengikuti luas relatif sisi terpendek, dibatasi
		// supaya total elemen tetap di bawah 3000 pada density maksimum.
		const area = Math.min(2.2, (width * height) / (unit * unit));

		// Seed: rotasi palet, posisi inti galaksi, dan fase lekukan debu.
		const colorOffset = Math.floor(rng() * COLORS);
		const coreS = lerp(-0.07, 0.07, rng()) * diag;
		const dustPhase = rng() * Math.PI * 2;
		const dustPhase2 = rng() * Math.PI * 2;

		const point = (s: number, t: number): [number, number] => [
			cx + dx * s + px * t,
			cy + dy * s + py * t
		];
		// Tonjolan inti: 1 di dekat coreS, meluruh menjauhinya.
		const coreFactor = (s: number) => Math.exp(-(((s - coreS) / (diag * 0.24)) ** 2));
		// Sebaran gaussian kasar di [-1, 1] dari tiga undian rng.
		const gauss = () => (rng() + rng() + rng() - 1.5) / 1.5;
		const rotated = (x: number, y: number) => `rotate(${num(angle)} ${num(x)} ${num(y)})`;
		// Warna pita bergeser halus dari slot palet ke slot berikutnya
		// sepanjang sumbu (campuran OKLCH, disampel 25 titik). Bintang
		// condong memakai warna zona setempat supaya tidak jadi confetti.
		const labs = colors.map((color) => hexToOklab(color.slice(1)));
		const zoneStops = Array.from({ length: 25 }, (_, i) => {
			const u = (i / 24) * (COLORS - 1);
			const a = Math.min(COLORS - 2, Math.floor(u));
			const from = labs[(a + colorOffset) % COLORS];
			const to = labs[(a + 1 + colorOffset) % COLORS];
			return `#${oklabToHex(gamutMap(mixOklch(from, to, u - a)))}`;
		});
		const zoneColor = (s: number) => zoneStops[Math.round(clamp01((s / diag + 0.56) / 1.12) * 24)];

		let out = el('rect', { width, height, fill: background });

		// Bintang lapangan tipis di luar pita, digambar paling belakang.
		const fieldCount = Math.round((24 + 6 * density) * area);
		for (let i = 0; i < fieldCount; i++) {
			const bright = rng() < 0.05;
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * (0.001 + rng() * rng() * 0.0022) * (bright ? 1.7 : 1),
				fill: colors[(i + colorOffset) % COLORS],
				opacity: bright ? 0.85 : lerp(0.16, 0.5, rng())
			});
		}

		// Cahaya pita: elips-elips tumpang tindih sepanjang sumbu, warnanya
		// bergeser mengikuti zona palet dari ujung ke ujung. Softness
		// melebarkan elips sekaligus menipiskan opasitasnya; di dekat inti
		// pita melebar dan menguat (tonjolan galaksi).
		// Segmen rapat dan sangat tumpang tindih supaya tepi elips tidak
		// terbaca sebagai sisik; opasitas per elips kecil, jumlahnya yang
		// membangun cahaya.
		const glowSegments = 84;
		for (let i = 0; i < glowSegments; i++) {
			const s = lerp(-0.56, 0.56, i / (glowSegments - 1)) * diag;
			const cf = coreFactor(s);
			const t = (rng() - 0.5) * halfWidth * 0.35 * (1 - cf * 0.5);
			const [x, y] = point(s, t);
			const color = zoneColor(s);
			const rx = (diag / glowSegments) * 6;
			const ry = halfWidth * (0.85 + 0.85 * cf) * (0.5 + 0.8 * softness);
			out += el('ellipse', {
				cx: x,
				cy: y,
				rx,
				ry,
				fill: color,
				opacity: (0.008 + 0.014 * cf) * (1.15 - 0.45 * softness),
				transform: rotated(x, y)
			});
			out += el('ellipse', {
				cx: x,
				cy: y,
				rx: rx * 0.9,
				ry: ry * 0.48,
				fill: color,
				opacity: (0.011 + 0.03 * cf) * (1.1 - 0.4 * softness),
				transform: rotated(x, y)
			});
		}

		// Jalur debu gelap: elips memanjang berwarna latar yang memotong
		// cahaya pita jadi celah (Great Rift), terkuat di dekat inti.
		// Satu jalur utama dekat tengah, dua cabang lebih tipis di sisinya.
		const lanes = [
			{ offset: 0.16, width: 0.2, opacity: 0.17, segments: 54, phase: dustPhase, wiggle: 0.11 },
			{ offset: -0.48, width: 0.13, opacity: 0.11, segments: 42, phase: dustPhase2, wiggle: 0.15 },
			{
				offset: 0.62,
				width: 0.1,
				opacity: 0.09,
				segments: 34,
				phase: dustPhase2 + 2.1,
				wiggle: 0.18
			}
		];
		for (const lane of lanes) {
			for (let i = 0; i < lane.segments; i++) {
				const s = lerp(-0.54, 0.54, i / (lane.segments - 1)) * diag;
				const cf = coreFactor(s);
				const t =
					(lane.offset +
						Math.sin((s / diag) * 9 + lane.phase) * lane.wiggle +
						(rng() - 0.5) * 0.12) *
					halfWidth;
				const [x, y] = point(s, t);
				out += el('ellipse', {
					cx: x,
					cy: y,
					rx: (diag / lane.segments) * 5,
					ry: halfWidth * lane.width * (0.55 + 0.75 * cf) * (0.8 + 0.4 * rng()),
					fill: background,
					opacity: lane.opacity * (0.35 + 0.65 * cf) * (0.75 + 0.25 * rng()),
					transform: rotated(x, y)
				});
			}
		}
		// Gumpalan debu memanjang yang berserak di dalam pita.
		for (let i = 0; i < 16; i++) {
			const s = (rng() * 2 - 1) * 0.5 * diag;
			const [x, y] = point(s, gauss() * halfWidth * 1.1);
			const rx = unit * lerp(0.02, 0.045, rng());
			out += el('ellipse', {
				cx: x,
				cy: y,
				rx,
				ry: rx * 0.35,
				fill: background,
				opacity: lerp(0.1, 0.24, rng()) * (0.4 + 0.6 * coreFactor(s)),
				transform: rotated(x, y)
			});
		}

		// Gugus bintang pita: padat di garis tengah dan dekat inti,
		// menipis ke tepi pita dan ke ujung-ujungnya.
		const starCount = Math.round(88 * density * area);
		for (let i = 0; i < starCount; i++) {
			const s = (rng() * 2 - 1) * 0.56 * diag;
			const t = gauss() * halfWidth * 1.55;
			const [x, y] = point(s, t);
			const cf = coreFactor(s);
			const edge = Math.exp(-((t / halfWidth) ** 2));
			out += el('circle', {
				cx: x,
				cy: y,
				r: unit * (0.0012 + rng() ** 2 * 0.0034) * (0.8 + 0.55 * cf),
				fill: rng() < 0.55 ? zoneColor(s) : colors[(i + colorOffset) % COLORS],
				opacity: clamp01(0.26 + 0.74 * edge * (0.45 + 0.55 * rng()) * (0.7 + 0.5 * cf))
			});
		}

		// Bintang terang di depan: halo lembut mengikuti softness dan
		// sebagian berkilau silang tipis.
		const brightCount = Math.round(2.5 * density * area);
		for (let i = 0; i < brightCount; i++) {
			const s = (rng() * 2 - 1) * 0.52 * diag;
			const [x, y] = point(s, gauss() * halfWidth * 1.1);
			const r = unit * lerp(0.0035, 0.0065, rng());
			const color = rng() < 0.55 ? zoneColor(s) : colors[(i + colorOffset) % COLORS];
			if (softness > 0) {
				out += el('circle', {
					cx: x,
					cy: y,
					r: r * (1.8 + 2.6 * softness),
					fill: color,
					opacity: 0.05 + 0.13 * softness
				});
			}
			if (rng() < 0.6) {
				const len = r * (3 + 2 * rng());
				const sparkle = {
					stroke: color,
					'stroke-width': unit * 0.0012,
					'stroke-linecap': 'round',
					opacity: 0.45
				};
				out += el('line', { x1: x - len, y1: y, x2: x + len, y2: y, ...sparkle });
				out += el('line', { x1: x, y1: y - len, x2: x, y2: y + len, ...sparkle });
			}
			out += el('circle', { cx: x, cy: y, r, fill: color, opacity: 0.95 });
		}

		return out;
	}
};

export default milkyWayCore;
