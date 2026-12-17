import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 10, step: 1, default: 6 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.5, max: 1.6, step: 0.05, default: 1 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smoothstep = (lo: number, hi: number, v: number) => {
	const t = clamp((v - lo) / (hi - lo), 0, 1);
	return t * t * (3 - 2 * t);
};
/** Satu desimal cukup untuk ribuan subpath burung dan menjaga ukuran SVG ramping. */
const f = (n: number) => Math.round(n * 10) / 10;

interface Pt {
	x: number;
	y: number;
}

interface Bucket {
	color: string;
	opacity: number;
	width: number;
	d: string;
}

/**
 * Kawanan ribuan burung sebagai satu massa berpusar di langit senja: aliran
 * utama menebal menuju simpul pusaran, satu pita memisah lalu menyatu lagi
 * menyisakan lubang langit, dan tepinya hidup oleh lobus serta gerombolan
 * kecil yang lepas. Burung digambar sebagai goresan pendek searah terbang
 * (yang terdekat sebagai sayap chevron), digabung ke segelintir path.
 */
const murmuration: PatternModule = {
	id: 'murmuration',
	name: 'Murmuration',
	category: 'sky-weather',
	params: { density: DENSITY, spread: SPREAD, curve: CURVE },
	// Lebih sedikit burung dan massa sedikit lebih lebar supaya bentuk
	// pusarannya tetap terbaca di thumbnail, bukan jadi noda padat.
	thumbParams: { density: 4, spread: 1.1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const spread = Number(params.spread);
		const curve = Number(params.curve);
		const unit = Math.min(width, height);

		// Seed: rotasi peran warna, arah sapuan, dan fase bentuk massa.
		const offset = Math.floor(rng() * COLORS);
		const flip = rng() < 0.5;
		const spin = rng() < 0.5 ? 1 : -1;
		const headJitter = (rng() - 0.5) * 0.08;
		const tailJitter = (rng() - 0.5) * 0.1;
		const lobePhase = rng() * Math.PI * 2;
		const lobePhase2 = rng() * Math.PI * 2;
		const wobblePhase = rng() * Math.PI * 2;
		const knotPhase = rng() * Math.PI * 2;
		const sunJitter = (rng() - 0.5) * 0.14;

		const sunColor = colors[offset];
		const glowColor = colors[(offset + 1) % COLORS];
		const farColor = colors[(offset + 2) % COLORS];
		const hillColor = colors[(offset + 3) % COLORS];
		const flockColor = colors[(offset + 4) % COLORS];

		// Semua geometri dirancang menyapu kiri-bawah ke kanan-atas, lalu
		// dicerminkan utuh bila seed menghendaki arah sebaliknya.
		const X = (x: number) => (flip ? width - x : x);
		const A = (angle: number) => (flip ? Math.PI - angle : angle);

		// Tulang punggung aliran: kurva Bezier kuadrat dari ekor ke simpul.
		// `curve` menggeser titik kontrol ke atas sehingga aliran melengkung
		// makin kuat, dari sapuan hampir lurus sampai busur pusaran.
		const tail: Pt = { x: width * 0.05, y: height * (0.62 + tailJitter) };
		const head: Pt = { x: width * 0.7, y: height * (0.3 + headJitter) };
		const dirX = head.x - tail.x;
		const dirY = head.y - tail.y;
		const dirLen = Math.hypot(dirX, dirY) || 1;
		// Sisi bawah aliran (perut massa), konsisten sepanjang kurva.
		let downX = -dirY / dirLen;
		let downY = dirX / dirLen;
		if (downY < 0) {
			downX = -downX;
			downY = -downY;
		}
		const bend = (curve - 0.12) * 0.42 * unit;
		const control: Pt = {
			x: (tail.x + head.x) / 2 - downX * bend,
			y: (tail.y + head.y) / 2 - downY * bend
		};
		const spine = (t: number): Pt => {
			const u = 1 - t;
			return {
				x: u * u * tail.x + 2 * u * t * control.x + t * t * head.x,
				y: u * u * tail.y + 2 * u * t * control.y + t * t * head.y
			};
		};
		const spineAngle = (t: number) => {
			const dx = 2 * (1 - t) * (control.x - tail.x) + 2 * t * (head.x - control.x);
			const dy = 2 * (1 - t) * (control.y - tail.y) + 2 * t * (head.y - control.y);
			return Math.atan2(dy, dx);
		};
		// Setengah ketebalan massa: ekor runcing, menebal ke arah simpul,
		// dengan lobus bergelombang supaya tepinya tidak mulus seperti noda.
		const halfThick = (t: number) => {
			const profile = (0.12 + 0.88 * Math.sqrt(t)) * (1 - 0.42 * smoothstep(0.8, 1, t));
			const lobes = clamp(
				1 + 0.2 * Math.sin(t * 9 + lobePhase) + 0.12 * Math.sin(t * 17 + lobePhase2),
				0.66,
				1.32
			);
			return 0.115 * unit * spread * profile * lobes;
		};

		// Ember path per lapisan kedalaman: jauh pudar, inti pekat.
		const buckets: Bucket[] = [
			{ color: flockColor, opacity: 0.38, width: Math.max(0.7, unit * 0.0028), d: '' },
			{ color: flockColor, opacity: 0.66, width: Math.max(0.8, unit * 0.0036), d: '' },
			{ color: flockColor, opacity: 0.94, width: Math.max(0.9, unit * 0.0045), d: '' },
			{ color: flockColor, opacity: 0.95, width: Math.max(0.7, unit * 0.0021), d: '' }
		];
		const dashLen = [0.0048, 0.0062, 0.0078];
		const addBird = (
			x: number,
			y: number,
			angle: number,
			layer: number,
			chevronP: number,
			sizeJitter: number,
			chevronRoll: number
		) => {
			const cx = X(x);
			const a = A(angle);
			if (chevronRoll < chevronP) {
				// Burung terdekat: dua sayap menyapu ke belakang dari badan.
				const span = unit * 0.0135 * (0.75 + 0.6 * sizeJitter);
				const fx = Math.cos(a);
				const fy = Math.sin(a);
				const px = -fy;
				const py = fx;
				const tip = (side: number) =>
					`${f(cx + px * side * span * 0.5 - fx * span * 0.3)} ${f(y + py * side * span * 0.5 - fy * span * 0.3)}`;
				buckets[3].d += `M${tip(-1)}L${f(cx + fx * span * 0.12)} ${f(y + fy * span * 0.12)}L${tip(1)}`;
				return;
			}
			const half = (unit * dashLen[layer] * (0.75 + 0.55 * sizeJitter)) / 2;
			const dx = Math.cos(a) * half;
			const dy = Math.sin(a) * half;
			buckets[layer].d += `M${f(cx - dx)} ${f(y - dy)}l${f(dx * 2)} ${f(dy * 2)}`;
		};
		/** Lapisan dari kedalaman q (1 = inti massa, 0 = tepi). */
		const layerFor = (q: number, roll: number) =>
			roll < q * q * 0.88 ? 2 : roll < 0.35 + q * 0.55 ? 1 : 0;

		const areaFactor = clamp(Math.sqrt(Math.max(width, height) / unit), 0.85, 1.45);
		const total = Math.round(density * 520 * areaFactor);
		const streamCount = Math.round(total * 0.56);
		const knotCount = Math.round(total * 0.23);
		const ribbonCount = Math.round(total * 0.13);
		const strayCount = total - streamCount - knotCount - ribbonCount;

		// Aliran utama: t dibiaskan ke simpul, sebaran melintang segitiga
		// yang dipertajam supaya inti pekat dan tepi menipis hidup.
		for (let i = 0; i < streamCount; i++) {
			const t = Math.pow(rng(), 0.85);
			const gRaw = rng() + rng() - 1;
			const g = Math.sign(gRaw) * Math.pow(Math.abs(gRaw), 1.25);
			const angleJitter = (rng() - 0.5) * 0.35;
			const roll = rng();
			const sizeJitter = rng();
			const chevronRoll = rng();
			const p = spine(t);
			const a = spineAngle(t);
			let nx = -Math.sin(a);
			let ny = Math.cos(a);
			if (nx * downX + ny * downY < 0) {
				nx = -nx;
				ny = -ny;
			}
			// Perut massa sedikit lebih berat daripada punggungnya, dan garis
			// tengahnya bergoyang halus mengikuti fase seed.
			const belly = g > 0 ? 1.14 : 0.92;
			const wobble = Math.sin(t * 7 + wobblePhase) * 0.012 * unit * Math.sqrt(spread);
			const dist = g * halfThick(t) * belly + wobble;
			const q = (1 - Math.abs(g)) * (0.35 + 0.65 * t);
			addBird(
				p.x + nx * dist,
				p.y + ny * dist,
				a + angleJitter + g * 0.12,
				layerFor(q, roll),
				Math.abs(g) > 0.55 ? 0.04 : 0.01,
				sizeJitter,
				chevronRoll
			);
		}

		// Simpul pusaran di kepala aliran: sebagian burung mengikuti lengan
		// spiral searah putaran, sisanya mengisi cakram pekat di tengahnya.
		const knotR = 0.13 * unit * Math.pow(spread, 0.75);
		const turns = lerp(0.6, 2, curve);
		for (let i = 0; i < knotCount; i++) {
			const u = rng();
			const mode = rng();
			const aJitter = rng() - 0.5;
			const roll = rng();
			const sizeJitter = rng();
			const chevronRoll = rng();
			let r: number;
			let a: number;
			if (mode < 0.34) {
				r = knotR * clamp(0.12 + 0.88 * Math.pow(u, 0.7) + aJitter * 0.14, 0.04, 1.08);
				a =
					knotPhase +
					spin * (1 - r / knotR) * turns * Math.PI * 2 +
					aJitter * 1.4 * (0.3 + r / knotR);
			} else {
				r = knotR * Math.pow(u, 0.7);
				a = knotPhase + aJitter * Math.PI * 2;
			}
			const depth = 1 - r / knotR;
			addBird(
				head.x + Math.cos(a) * r,
				head.y + Math.sin(a) * r * 0.82,
				a + (spin * Math.PI) / 2 + aJitter * 0.2,
				layerFor(0.25 + depth * 0.75, roll),
				depth < 0.3 ? 0.05 : 0.01,
				sizeJitter,
				chevronRoll
			);
		}

		// Pita yang memisah dari perut aliran lalu menyatu lagi dekat simpul;
		// celah di antaranya adalah lubang langit yang membuat massa terbaca
		// berputar, bukan sekadar gumpalan. `curve` melebarkan celahnya.
		const ribbonGap = 0.17 * unit * spread * (0.6 + 0.65 * curve);
		const ribbonPoint = (s: number): Pt => {
			const base = spine(lerp(0.42, 0.9, s));
			const out = Math.pow(Math.sin(Math.PI * s), 0.9) * ribbonGap;
			return { x: base.x + downX * out, y: base.y + downY * out };
		};
		for (let i = 0; i < ribbonCount; i++) {
			const s = rng();
			const g = rng() + rng() - 1;
			const roll = rng();
			const sizeJitter = rng();
			const chevronRoll = rng();
			const p = ribbonPoint(s);
			const ahead = ribbonPoint(Math.min(1, s + 0.02));
			const behind = ribbonPoint(Math.max(0, s - 0.02));
			const a = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
			const ribbonHalf = (0.008 + 0.03 * Math.pow(Math.sin(Math.PI * s), 0.6)) * unit * spread;
			const dist = g * ribbonHalf;
			addBird(
				p.x - Math.sin(a) * dist,
				p.y + Math.cos(a) * dist,
				a + (rng() - 0.5) * 0.3,
				roll < 0.16 ? 2 : roll < 0.66 ? 1 : 0,
				0.08,
				sizeJitter,
				chevronRoll
			);
		}

		// Tepi hidup: gerombolan kecil lepas di luar batas massa dan
		// segelintir pengikut tertinggal di belakang ekor.
		const clusters: { p: Pt; angle: number }[] = [];
		for (let i = 0; i < 26; i++) {
			const t = Math.pow(rng(), 0.8);
			const side = rng() < 0.5 ? -1 : 1;
			const dist = halfThick(t) * lerp(1.15, 1.9, rng()) + 0.012 * unit;
			const base = spine(t);
			clusters.push({
				p: { x: base.x + downX * side * dist, y: base.y + downY * side * dist },
				angle: spineAngle(t)
			});
		}
		const tailAngle = spineAngle(0);
		for (let i = 0; i < strayCount; i++) {
			const mode = rng();
			const along = rng() + rng() - 1;
			const across = rng() + rng() - 1;
			const roll = rng();
			const sizeJitter = rng();
			const chevronRoll = rng();
			let x: number;
			let y: number;
			let a: number;
			if (mode < 0.2) {
				const back = Math.pow(rng(), 1.6) * 0.17 * unit;
				x =
					tail.x -
					Math.cos(tailAngle) * back +
					downX * across * 0.03 * unit * (0.3 + back / (0.17 * unit));
				y =
					tail.y -
					Math.sin(tailAngle) * back +
					downY * across * 0.03 * unit * (0.3 + back / (0.17 * unit));
				a = tailAngle;
			} else {
				const cluster = clusters[i % clusters.length];
				a = cluster.angle;
				x = cluster.p.x + Math.cos(a) * along * 0.05 * unit - Math.sin(a) * across * 0.018 * unit;
				y = cluster.p.y + Math.sin(a) * along * 0.05 * unit + Math.cos(a) * across * 0.018 * unit;
			}
			addBird(x, y, a + (rng() - 0.5) * 0.4, roll < 0.3 ? 1 : 0, 0.1, sizeJitter, chevronRoll);
		}

		// Langit senja: strata awan tipis, matahari rendah berpendar, dan
		// bukit alang-alang di dasar tempat kawanan akan bermalam.
		let out = el('rect', { width, height, fill: background });
		// Tiap strata dua elips bertumpuk supaya tepinya lunak, bukan piring.
		const strata: [number, number, string][] = [
			[0.15, 0.07, glowColor],
			[0.68, 0.09, farColor]
		];
		for (const [yFrac, opacity, fill] of strata) {
			const cx = X(width * lerp(0.3, 0.7, rng()));
			const cy = height * yFrac + (rng() - 0.5) * 0.03 * height;
			const rx = width * lerp(0.22, 0.34, rng());
			const ry = unit * lerp(0.007, 0.012, rng());
			out += el('ellipse', { cx, cy, rx: rx * 1.15, ry: ry * 2.4, fill, opacity: opacity * 0.45 });
			out += el('ellipse', { cx, cy, rx, ry, fill, opacity });
		}
		const sunX = width * (0.24 + sunJitter);
		const sunY = height * 0.865;
		const sunR = unit * 0.055;
		for (const [grow, opacity] of [
			[3.4, 0.03],
			[2.6, 0.045],
			[1.95, 0.06],
			[1.45, 0.08],
			[1.15, 0.1]
		] as const) {
			out += el('ellipse', {
				cx: X(sunX),
				cy: sunY,
				rx: sunR * grow,
				ry: sunR * grow * 0.62,
				fill: glowColor,
				opacity
			});
		}
		out += el('circle', { cx: X(sunX), cy: sunY, r: sunR, fill: sunColor, opacity: 0.85 });

		const hillTop = height * 0.945;
		const hillPts: Pt[] = [];
		for (let i = 0; i <= 4; i++) {
			hillPts.push({ x: (i / 4) * width, y: hillTop + (rng() - 0.5) * 0.022 * height });
		}
		let hillD = `M${f(X(hillPts[0].x))} ${f(height)}L${f(X(hillPts[0].x))} ${f(hillPts[0].y)}`;
		for (let i = 1; i < hillPts.length; i++) {
			const prev = hillPts[i - 1];
			const pt = hillPts[i];
			hillD += `Q${f(X((prev.x + pt.x) / 2))} ${f((prev.y + pt.y) / 2 - 0.008 * height)} ${f(X(pt.x))} ${f(pt.y)}`;
		}
		hillD += `L${f(X(width))} ${f(height)}Z`;
		out += el('path', { d: hillD, fill: hillColor, opacity: 0.9 });

		let reedsD = '';
		for (let i = 0; i < 70; i++) {
			const x = rng() * width;
			const baseY = hillTop + 0.035 * height;
			const reedH = unit * lerp(0.025, 0.07, Math.pow(rng(), 1.5));
			const lean = (rng() - 0.5) * 0.012 * unit;
			reedsD += `M${f(X(x))} ${f(baseY)}l${f(flip ? -lean : lean)} ${f(-reedH)}`;
		}
		out += el('path', {
			d: reedsD,
			fill: 'none',
			stroke: hillColor,
			'stroke-width': Math.max(0.6, unit * 0.0016),
			'stroke-linecap': 'round',
			opacity: 0.75
		});

		for (const bucket of buckets) {
			if (bucket.d === '') continue;
			out += el('path', {
				d: bucket.d,
				fill: 'none',
				stroke: bucket.color,
				'stroke-width': bucket.width,
				'stroke-linecap': 'round',
				opacity: bucket.opacity
			});
		}
		return out;
	}
};

export default murmuration;
