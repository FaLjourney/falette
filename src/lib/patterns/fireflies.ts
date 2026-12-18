import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 10, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.4, max: 2.2, step: 0.1, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };

/** colors[0..1] siluet rumput jauh/dekat, colors[2] halo, colors[3] inti cahaya. */
const COLORS = 4;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Fly {
	x: number;
	y: number;
	r: number;
	halo: number;
	opacity: number;
	/** Di belakang rumput depan (jauh) atau di depannya (dekat). */
	front: boolean;
}

/**
 * Satu lapis siluet rumput: garis tanah bergelombang dengan bilah-bilah
 * runcing miring acak di sepanjang tepinya, sebagai satu path.
 */
function grassLayer(
	width: number,
	height: number,
	unit: number,
	baseY: number,
	bladeH: number,
	rng: () => number
): string {
	// Jumlah bilah dibatasi supaya path tetap ringan di kanvas sangat lebar.
	const step = Math.max(unit * 0.016, width / 420);
	const blades = Math.ceil(width / step);
	const waveAmp = height * 0.012;
	const waveFreq = lerp(1.2, 2.4, rng());
	const wavePhase = rng() * Math.PI * 2;
	const groundY = (x: number) =>
		baseY + Math.sin((x / width) * Math.PI * 2 * waveFreq + wavePhase) * waveAmp;
	let d = `M${num(-step)} ${num(height)} L${num(-step)} ${num(groundY(0))}`;
	for (let i = 0; i <= blades; i++) {
		const x = i * step;
		const gy = groundY(x);
		// Bilah: naik melengkung ke ujung miring, turun ke pangkal berikutnya.
		// Tinggi bervariasi kuat supaya tepinya tidak seperti sisir rata.
		const h = bladeH * lerp(0.35, 1.25, rng() * rng() + rng() * 0.35);
		const lean = (rng() - 0.5) * step * 1.6;
		const tipX = x + step * 0.5 + lean;
		d +=
			` Q${num(x + step * 0.18)} ${num(gy - h * 0.55)} ${num(tipX)} ${num(gy - h)}` +
			` Q${num(x + step * 0.82)} ${num(gy - h * 0.45)} ${num(x + step)} ${num(groundY(x + step))}`;
	}
	d += ` L${num(width + step)} ${num(height)} Z`;
	return d;
}

/** Kunang-kunang: titik cahaya kecil berpendar lembut di atas siluet rumput malam. */
const fireflies: PatternModule = {
	id: 'fireflies',
	name: 'Fireflies',
	category: 'sky-weather',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Inti diperbesar supaya titiknya terbaca di thumbnail 152–240px;
	// density dan softness dekat bawaan supaya jumlah dan pendarnya jujur.
	thumbParams: { density: 6, size: 1.8, softness: 0.55 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);

		let out = el('rect', { width, height, fill: background });
		// Pendar radial: terang di tengah, habis sebelum tepi lingkaran halo
		// supaya tidak terbaca sebagai cakram bokeh. Softness menggeser titik
		// tengah gradien keluar dan menaikkan opasitasnya.
		const stops =
			el('stop', { offset: '0%', 'stop-color': colors[2], 'stop-opacity': 0.5 }) +
			el('stop', {
				offset: `${num(lerp(22, 58, softness))}%`,
				'stop-color': colors[2],
				'stop-opacity': lerp(0.1, 0.3, softness)
			}) +
			el('stop', { offset: '100%', 'stop-color': colors[2], 'stop-opacity': 0 });
		out += el('defs', {}, el('radialGradient', { id: 'fireflies-glow' }, stops));

		// Rumput digambar dari seed lebih dulu supaya mengubah density
		// tidak menggeser bilah-bilahnya; path-nya disisipkan belakangan.
		const backGrass = grassLayer(width, height, unit, height * 0.82, height * 0.055, rng);
		const frontGrass = grassLayer(width, height, unit, height * 0.9, height * 0.085, rng);
		const area = Math.min(2.2, (width * height) / (unit * unit));
		const count = Math.round(7 * density * area);
		const flies: Fly[] = [];
		for (let i = 0; i < count; i++) {
			// Bias rendah: kebanyakan melayang tepat di atas rumput,
			// sedikit yang naik tinggi ke langit.
			const y = height * (0.88 - 0.7 * Math.pow(rng(), 2.4));
			const near = rng() < 0.14;
			const r = unit * 0.0045 * size * lerp(0.65, 1.35, rng()) * (near ? 1.7 : 1);
			// Halo dibatasi keras: pendar lembut, bukan bokeh besar,
			// bahkan saat size dan softness sama-sama maksimum.
			const halo = Math.min(r * (2.1 + 3.6 * softness), unit * 0.042);
			flies.push({
				x: rng() * width,
				y,
				r,
				halo,
				// Kerlip: sebagian redup jauh, sedikit yang menyala penuh.
				opacity: lerp(0.3, 1, Math.pow(rng(), 1.4)),
				front: near || rng() < 0.45
			});
		}
		const drawFly = (fly: Fly) =>
			el('circle', {
				cx: fly.x,
				cy: fly.y,
				r: fly.halo,
				fill: 'url(#fireflies-glow)',
				opacity: fly.opacity
			}) +
			el('circle', {
				cx: fly.x,
				cy: fly.y,
				r: fly.r,
				fill: colors[3],
				opacity: Math.min(1, fly.opacity + 0.25)
			});

		// Rumput jauh lebih pucat (memudar ke latar), rumput dekat siluet tegas.
		out += el('path', { d: backGrass, fill: colors[0], opacity: 0.5 });
		for (const fly of flies) {
			if (!fly.front) out += drawFly(fly);
		}
		out += el('path', { d: frontGrass, fill: colors[1], opacity: 0.94 });
		for (const fly of flies) {
			if (fly.front) out += drawFly(fly);
		}
		return out;
	}
};

export default fireflies;
