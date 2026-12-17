import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1.6, step: 0.05, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Point {
	x: number;
	y: number;
}

/** Jalur mulus melewati titik-titik lewat kurva kuadratik di titik tengahnya. */
function smoothPath(points: Point[]): string {
	let d = `M${num(points[0].x)} ${num(points[0].y)}`;
	for (let i = 1; i < points.length - 1; i++) {
		const midX = (points[i].x + points[i + 1].x) / 2;
		const midY = (points[i].y + points[i + 1].y) / 2;
		d += `Q${num(points[i].x)} ${num(points[i].y)} ${num(midX)} ${num(midY)}`;
	}
	const last = points[points.length - 1];
	return `${d}L${num(last.x)} ${num(last.y)}`;
}

/** Kubah payung dengan tepi bawah berlekuk (lobus) seperti ubur-ubur asli. */
function bellPath(cx: number, rimY: number, rx: number, ry: number, lobes: number): string {
	let d =
		`M${num(cx - rx)} ${num(rimY)}` +
		`C${num(cx - rx)} ${num(rimY - ry * 0.72)} ${num(cx - rx * 0.55)} ${num(rimY - ry)} ${num(cx)} ${num(rimY - ry)}` +
		`C${num(cx + rx * 0.55)} ${num(rimY - ry)} ${num(cx + rx)} ${num(rimY - ry * 0.72)} ${num(cx + rx)} ${num(rimY)}`;
	const seg = (2 * rx) / lobes;
	for (let i = 0; i < lobes; i++) {
		const x1 = cx + rx - seg * (i + 1);
		d += `Q${num(x1 + seg / 2)} ${num(rimY + ry * 0.13)} ${num(x1)} ${num(rimY)}`;
	}
	return `${d}Z`;
}

interface Jelly {
	cx: number;
	rimY: number;
	rx: number;
	ry: number;
	depth: number;
	phase: number;
	sway: number;
	colorShift: number;
}

/** Translucent jellyfish drifting in depth layers, bells ribbed, tentacles in coherent waves. */
const jellyfish: PatternModule = {
	id: 'jellyfish',
	name: 'Jellyfish',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Lebih sedikit dan lebih besar di thumbnail supaya payungnya terbaca.
	thumbParams: { density: 5, size: 1.2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		// Seed: rotasi peran warna, jadi tiap seed beda warna payungnya.
		const offset = Math.floor(rng() * COLORS);
		const bell = colors[offset % COLORS];
		const inner = colors[(offset + 1) % COLORS];
		const tentacle = colors[(offset + 2) % COLORS];
		const gonad = colors[(offset + 3) % COLORS];
		const sparkle = colors[(offset + 4) % COLORS];

		let out = el('rect', { width, height, fill: background });

		// Gelembung dan plankton tipis di latar.
		const bubbles = Math.round(16 + density * 2);
		for (let i = 0; i < bubbles; i++) {
			const bx = rng() * width;
			const by = rng() * height;
			const br = unit * lerp(0.003, 0.011, rng() ** 2);
			const opacity = lerp(0.12, 0.38, rng());
			out +=
				rng() < 0.4
					? el('circle', {
							cx: bx,
							cy: by,
							r: br,
							fill: 'none',
							stroke: sparkle,
							'stroke-width': Math.max(0.6, unit * 0.0012),
							'stroke-opacity': opacity
						})
					: el('circle', { cx: bx, cy: by, r: br, fill: sparkle, 'fill-opacity': opacity });
		}

		// Posisi di kisi berjitter supaya kawanan menyebar dan tentakel
		// antar individu tidak saling menjerat.
		const cols = Math.max(1, Math.ceil(Math.sqrt(density * (width / height))));
		const rows = Math.ceil(density / cols);
		const cellW = width / cols;
		const cellH = height / rows;
		const cellUnit = Math.sqrt(cellW * cellH);
		const jellies: Jelly[] = [];
		for (let i = 0; i < density; i++) {
			const cell = Math.floor((i * cols * rows) / density);
			const col = cell % cols;
			const row = Math.floor(cell / cols);
			const depth = rng();
			// Denyut payung: yang menyempit jadi lebih tinggi, dan sebaliknya.
			const pulse = rng();
			const r = cellUnit * 0.24 * size * lerp(0.62, 1.12, depth);
			jellies.push({
				cx: (col + 0.5) * cellW + (rng() - 0.5) * cellW * 0.36,
				rimY: (row + 0.34) * cellH + (rng() - 0.5) * cellH * 0.16,
				rx: r * lerp(1.06, 0.9, pulse),
				ry: r * lerp(0.88, 1.14, pulse),
				depth,
				phase: rng() * Math.PI * 2,
				sway: (rng() - 0.5) * r * 0.55,
				colorShift: rng() < 0.35 ? 1 : 0
			});
		}
		// Yang jauh digambar dulu: lebih kecil dan lebih pudar.
		jellies.sort((a, b) => a.depth - b.depth);

		// Softness: payung makin tembus cahaya, halo makin terasa, gelombang
		// tentakel makin lebar dan lambat.
		const bellOpacity = lerp(0.78, 0.4, softness);
		const innerOpacity = lerp(0.6, 0.32, softness);
		const waveAmp = lerp(0.03, 0.075, softness);
		const waveFreq = lerp(5.4, 3.4, softness);

		for (const j of jellies) {
			const alpha = lerp(0.42, 1, j.depth);
			const myBell = j.colorShift ? inner : bell;
			const myInner = j.colorShift ? bell : inner;

			// Halo cahaya lembut di sekeliling payung.
			out += el('ellipse', {
				cx: j.cx,
				cy: j.rimY - j.ry * 0.35,
				rx: j.rx * 1.5,
				ry: j.ry * 1.3,
				fill: myBell,
				'fill-opacity': (0.015 + softness * 0.05) * alpha
			});
			out += el('ellipse', {
				cx: j.cx,
				cy: j.rimY - j.ry * 0.35,
				rx: j.rx * 1.22,
				ry: j.ry * 1.08,
				fill: myBell,
				'fill-opacity': (0.03 + softness * 0.09) * alpha
			});

			// Tentakel: fase bergradasi halus antar tetangga dan amplitudo
			// kecil, jadi gelombangnya mengalir seirama, tidak kusut.
			const tentacles = 11;
			for (let t = 0; t < tentacles; t++) {
				const spread = lerp(-0.85, 0.85, t / (tentacles - 1));
				const x0 = j.cx + spread * j.rx;
				const len = j.rx * lerp(2.5, 1.9, Math.abs(spread));
				const points: Point[] = [];
				const segments = 8;
				for (let s = 0; s <= segments; s++) {
					const f = s / segments;
					points.push({
						x:
							x0 +
							j.sway * f ** 1.5 +
							Math.sin(j.phase + spread * 0.9 + f * waveFreq) * j.rx * waveAmp * f,
						y: j.rimY + len * f
					});
				}
				out += el('path', {
					d: smoothPath(points),
					fill: 'none',
					stroke: tentacle,
					'stroke-width': Math.max(0.7, j.rx * lerp(0.016, 0.03, softness)),
					'stroke-linecap': 'round',
					'stroke-opacity': lerp(0.85, 0.52, softness) * alpha * lerp(1, 0.65, Math.abs(spread))
				});
			}

			// Lengan oral berumbai di tengah, lebih pendek dari tentakel.
			for (let arm = -1; arm <= 1; arm++) {
				const x0 = j.cx + arm * j.rx * 0.22;
				const len = j.rx * 1.45;
				const left: Point[] = [];
				const right: Point[] = [];
				const segments = 10;
				for (let s = 0; s <= segments; s++) {
					const f = s / segments;
					const cxArm =
						x0 +
						j.sway * 0.7 * f ** 1.5 +
						Math.sin(j.phase + arm * 0.7 + f * waveFreq * 0.8) * j.rx * waveAmp * 0.8 * f;
					const w = j.rx * 0.09 * (1 - f * 0.55) * (0.72 + 0.28 * Math.sin(f * 11 + j.phase + arm));
					left.push({ x: cxArm - w, y: j.rimY + len * f });
					right.unshift({ x: cxArm + w, y: j.rimY + len * f });
				}
				const ribbon = [...left, ...right]
					.map((p, i) => `${i === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`)
					.join('');
				out += el('path', {
					d: `${ribbon}Z`,
					fill: myInner,
					'fill-opacity': lerp(0.55, 0.34, softness) * alpha
				});
			}

			// Payung luar tembus cahaya, lalu kubah dalam yang lebih pekat.
			out += el('path', {
				d: bellPath(j.cx, j.rimY, j.rx, j.ry, 8),
				fill: myBell,
				'fill-opacity': bellOpacity * alpha
			});
			out += el('path', {
				d: bellPath(j.cx, j.rimY - j.ry * 0.07, j.rx * 0.72, j.ry * 0.8, 6),
				fill: myInner,
				'fill-opacity': innerOpacity * alpha
			});

			// Rusuk radial dari puncak ke tepi payung.
			for (const spread of [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78]) {
				const d =
					`M${num(j.cx + spread * j.rx * 0.16)} ${num(j.rimY - j.ry * 0.93)}` +
					`Q${num(j.cx + spread * j.rx * 0.96)} ${num(j.rimY - j.ry * 0.58)} ` +
					`${num(j.cx + spread * j.rx * 0.97)} ${num(j.rimY - j.ry * 0.03)}`;
				out += el('path', {
					d,
					fill: 'none',
					stroke: tentacle,
					'stroke-width': Math.max(0.6, j.rx * 0.018),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.38 * alpha
				});
			}

			// Empat gonad melingkar di dekat puncak, ciri ubur-ubur bulan.
			for (let g = 0; g < 4; g++) {
				const angle = (g / 4) * Math.PI * 2 + Math.PI / 4;
				const gx = j.cx + Math.cos(angle) * j.rx * 0.24;
				const gy = j.rimY - j.ry * 0.64 + Math.sin(angle) * j.ry * 0.15;
				out += el('ellipse', {
					cx: gx,
					cy: gy,
					rx: j.rx * 0.14,
					ry: j.ry * 0.1,
					fill: gonad,
					'fill-opacity': 0.55 * alpha,
					transform: `rotate(${num((angle * 180) / Math.PI + 90)} ${num(gx)} ${num(gy)})`
				});
			}

			// Kilau di sisi atas payung.
			out += el('path', {
				d:
					`M${num(j.cx - j.rx * 0.64)} ${num(j.rimY - j.ry * 0.52)}` +
					`Q${num(j.cx - j.rx * 0.56)} ${num(j.rimY - j.ry * 0.87)} ` +
					`${num(j.cx - j.rx * 0.16)} ${num(j.rimY - j.ry * 0.94)}`,
				fill: 'none',
				stroke: sparkle,
				'stroke-width': Math.max(0.8, j.rx * 0.045),
				'stroke-linecap': 'round',
				'stroke-opacity': 0.55 * alpha
			});
		}
		return out;
	}
};

export default jellyfish;
