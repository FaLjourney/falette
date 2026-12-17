import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const STRETCH: NumberParamDef = { type: 'number', min: 2, max: 4.5, step: 0.25, default: 3 };
const ANGLE: NumberParamDef = { type: 'number', min: 30, max: 60, step: 1, default: 45 };

const COLORS = 5;

/**
 * Persegi panjang disusun zigzag tulang ikan: ujung satu papan bertemu sisi
 * papan tegak lurusnya, bukan bertemu ujung seperti chevron.
 *
 * Di kerangka (u, v) yang diputar `angle` dari layar, papan menjadi
 * horizontal [0, L]x[0, W] dan vertikal [L, L+W]x[W-L, W]. Motif dua papan
 * itu ditranslasikan oleh S=(L+W, W-L) sepanjang rantai dan T=(W, W) ke
 * rantai sebelahnya; luas jajar genjang S-T tepat 2LW, jadi ubin menutup
 * bidang tanpa celah untuk rasio L/W berapa pun. Celah nat kecil diukir
 * dengan mengecilkan tiap papan, latar mengintip sebagai garis nat.
 */
const herringbone: PatternModule = {
	id: 'herringbone',
	name: 'Herringbone',
	category: 'tiles-textiles',
	params: { density: DENSITY, stretch: STRETCH, angle: ANGLE },
	// Papan lebih besar di thumbnail supaya kuncian zigzagnya terbaca.
	thumbParams: { density: 4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const stretch = Number(params.stretch);
		const angle = (Number(params.angle) * Math.PI) / 180;
		// Lebar papan: `density` papan membentang selebar kanvas.
		const w = (width * Math.SQRT2) / (density * (stretch + 1));
		const l = w * stretch;
		const gap = w * 0.07;

		// Seed: geseran fase pola, cermin kiri-kanan, dan putaran warna.
		const phaseU = rng() * (l + w);
		const phaseV = rng() * (l + w);
		const mirror = rng() < 0.5 ? -1 : 1;
		const colorOffset = Math.floor(rng() * COLORS);

		// Sumbu u menanjak ke kanan, sumbu v menanjak ke kiri (dicerminkan seed).
		const eu = { x: mirror * Math.cos(angle), y: -Math.sin(angle) };
		const ev = { x: -mirror * Math.sin(angle), y: -Math.cos(angle) };
		const origin = {
			x: width / 2 + phaseU * eu.x + phaseV * ev.x,
			y: height / 2 + phaseU * eu.y + phaseV * ev.y
		};
		const toScreen = (u: number, v: number) => ({
			x: origin.x + u * eu.x + v * ev.x,
			y: origin.y + u * eu.y + v * ev.y
		});

		// Rentang indeks kisi yang menjangkau kanvas: sudut layar dibawa ke
		// (u, v), lalu i=(u-v)/2L dan j=(v-i(W-L))/W dari S dan T di atas.
		let iMin = Infinity;
		let iMax = -Infinity;
		let jMin = Infinity;
		let jMax = -Infinity;
		for (const [cx, cy] of [
			[0, 0],
			[width, 0],
			[0, height],
			[width, height]
		]) {
			const px = cx - origin.x;
			const py = cy - origin.y;
			const u = px * eu.x + py * eu.y;
			const v = px * ev.x + py * ev.y;
			const i = (u - v) / (2 * l);
			const j = (v - i * (w - l)) / w;
			iMin = Math.min(iMin, i);
			iMax = Math.max(iMax, i);
			jMin = Math.min(jMin, j);
			jMax = Math.max(jMax, j);
		}

		let out = el('rect', { width, height, fill: background });
		const plank = (u0: number, v0: number, u1: number, v1: number, color: string) => {
			const pts = [
				toScreen(u0 + gap / 2, v0 + gap / 2),
				toScreen(u1 - gap / 2, v0 + gap / 2),
				toScreen(u1 - gap / 2, v1 - gap / 2),
				toScreen(u0 + gap / 2, v1 - gap / 2)
			];
			if (
				pts.every((p) => p.x < 0) ||
				pts.every((p) => p.x > width) ||
				pts.every((p) => p.y < 0) ||
				pts.every((p) => p.y > height)
			)
				return;
			const points = pts.map((p) => `${num(p.x)},${num(p.y)}`).join(' ');
			out += el('polygon', { points, fill: color });
		};

		for (let i = Math.floor(iMin) - 2; i <= Math.ceil(iMax) + 2; i++) {
			for (let j = Math.floor(jMin) - 2; j <= Math.ceil(jMax) + 2; j++) {
				const u = i * (l + w) + j * w;
				const v = i * (w - l) + j * w;
				// Warna bergeser tiap langkah kisi supaya papan bertetangga,
				// termasuk pasangan dalam motif, tidak pernah sewarna.
				const base = i + 2 * j + colorOffset;
				plank(u, v, u + l, v + w, colors[((base % COLORS) + COLORS) % COLORS]);
				plank(
					u + l,
					v + w - l,
					u + l + w,
					v + w,
					colors[(((base + 2) % COLORS) + COLORS) % COLORS]
				);
			}
		}
		return out;
	}
};

export default herringbone;
