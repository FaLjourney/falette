import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 8, max: 32, step: 1, default: 18 };
const SIZE: NumberParamDef = { type: 'number', min: 0.15, max: 1, step: 0.05, default: 0.8 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 45, step: 5, default: 15 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Titik-titik yang ukurannya mengikuti terang-gelap medan tonal lembut,
 * seperti cetak koran lama: daerah gelap titiknya besar dan rapat terasa,
 * daerah terang tinggal titik kecil. Warna mengikuti pita tonal yang sama.
 */
const halftone: PatternModule = {
	id: 'halftone',
	name: 'Halftone',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, angle: ANGLE },
	// Di thumbnail titik harus tetap terbaca sebagai titik, bukan tekstur abu.
	thumbParams: { density: 12, size: 0.9 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const angle = (Number(params.angle) * Math.PI) / 180;
		const step = width / density;
		const cx = width / 2;
		const cy = height / 2;
		const diag = Math.hypot(width, height);
		// Seed: dua gumpalan tonal (pusat, sebaran, bobot), arah gradien
		// dasar, dan geseran urutan warna. Urutan rng tetap apa pun
		// parameternya, jadi mengubah parameter tidak mengacak medan.
		const blobs = [0, 1].map((i) => ({
			x: width * lerp(0.15, 0.85, rng()),
			y: height * lerp(0.12, 0.88, rng()),
			sigma: diag * lerp(0.22, 0.38, rng()),
			weight: i === 0 ? 1 : lerp(0.45, 0.8, rng())
		}));
		const dir = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		const cosA = Math.cos(angle);
		const sinA = Math.sin(angle);
		// Kisi diputar sebesar sudut layar cetak mengelilingi pusat kanvas;
		// rentang u/v adalah kotak pembatas kanvas dalam kerangka terputar.
		const eu = (width * Math.abs(cosA) + height * Math.abs(sinA)) / 2 + step;
		const ev = (width * Math.abs(sinA) + height * Math.abs(cosA)) / 2 + step;
		const points: { x: number; y: number; tone: number }[] = [];
		let lo = Infinity;
		let hi = -Infinity;
		for (let iu = -Math.ceil(eu / step); iu <= Math.ceil(eu / step); iu++) {
			for (let iv = -Math.ceil(ev / step); iv <= Math.ceil(ev / step); iv++) {
				const u = iu * step;
				const v = iv * step;
				const x = cx + u * cosA - v * sinA;
				const y = cy + u * sinA + v * cosA;
				if (x < -step || x > width + step || y < -step || y > height + step) continue;
				let tone = 0.3 * (0.5 + ((x - cx) * Math.cos(dir) + (y - cy) * Math.sin(dir)) / diag);
				for (const blob of blobs) {
					const d2 = (x - blob.x) ** 2 + (y - blob.y) ** 2;
					tone += blob.weight * Math.exp(-d2 / (2 * blob.sigma ** 2));
				}
				points.push({ x, y, tone });
				if (tone < lo) lo = tone;
				if (tone > hi) hi = tone;
			}
		}
		let out = el('rect', { width, height, fill: background });
		for (const point of points) {
			// Normalisasi ke rentang penuh supaya setiap seed punya titik
			// terkecil sampai terbesar dan kelima pita warna terpakai.
			// Akar kuadrat: luas titik sebanding dengan kegelapan, seperti
			// tinta halftone sungguhan. Tanpa jepitan radius, jadi size
			// selalu berpengaruh sampai nilai maksimumnya.
			const tone = lerp(0.04, 1, (point.tone - lo) / (hi - lo));
			const r = (step / 2) * size * Math.sqrt(tone);
			const band = Math.min(COLORS - 1, Math.floor(tone * COLORS));
			out += el('circle', {
				cx: point.x,
				cy: point.y,
				r,
				fill: colors[(band + colorOffset) % COLORS]
			});
		}
		return out;
	}
};

export default halftone;
