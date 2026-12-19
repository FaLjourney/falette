import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.2, max: 0.9, step: 0.05, default: 0.5 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Hutan mini jamur: tudung berbintik bertangkai tumbuh berlapis dari dasar
 * hutan. Bintik hanya menempel di tudung, mengikuti lengkung kubahnya.
 */
const mushroomCaps: PatternModule = {
	id: 'mushroom-caps',
	name: 'Mushroom Caps',
	category: 'landscape',
	params: { density: DENSITY, height: HEIGHT, spread: SPREAD },
	// Lebih jarang supaya terbaca kecil; tinggi dan lebar tudung sama dengan
	// bawaan supaya thumbnail mewakili hasil sebenarnya.
	thumbParams: { density: 5, height: 0.5, spread: 1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const tall = Number(params.height);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		// Peran warna dari luminansi palet: dua warna paling terang jadi
		// tangkai dan bintik, tiga sisanya jadi tudung tiap lapisan.
		const luminance = (hex: string) => {
			const n = parseInt(hex.slice(1), 16);
			return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
		};
		const byLight = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const stemFill = byLight[3];
		const spotFill = byLight[4];
		let out = el('rect', { width, height, fill: background });

		// Tanpa batang pohon latar: garis vertikalnya terbaca tirai, dan
		// kedalaman sudah datang dari tiga lapisan gundukan di bawah.

		// Satu jamur: tangkai ramping melengkung, sisi bawah tudung, kubah
		// tudung, lalu bintik-bintik yang duduk di permukaan kubah itu.
		const mushroom = (
			baseX: number,
			baseY: number,
			stemH: number,
			capR: number,
			capFill: string,
			opacity: number
		) => {
			const lean = lerp(-1, 1, rng()) * capR * 0.22;
			const capX = baseX + lean;
			const capY = baseY - stemH;
			// Kubah rendah dan lebar, bukan kubah tinggi sempit.
			const capH = capR * lerp(0.52, 0.68, rng());
			const stemW = clamp(capR * 0.46, unit * 0.016, unit * 0.065);
			const topW = stemW * 0.68;
			// Tangkai: melebar di pangkal, menyempit ke bawah tudung.
			out += el('path', {
				d:
					`M${num(baseX - stemW / 2)} ${num(baseY)}` +
					`Q${num(baseX - stemW * 0.32 + lean * 0.4)} ${num(baseY - stemH * 0.55)} ` +
					`${num(capX - topW / 2)} ${num(capY + capR * 0.1)}` +
					`L${num(capX + topW / 2)} ${num(capY + capR * 0.1)}` +
					`Q${num(baseX + stemW * 0.32 + lean * 0.4)} ${num(baseY - stemH * 0.55)} ` +
					`${num(baseX + stemW / 2)} ${num(baseY)}Z`,
				fill: stemFill,
				'fill-opacity': opacity
			});
			// Sisi bawah tudung mengintip sebagai lensa tipis di bawah kubah.
			out += el('ellipse', {
				cx: capX,
				cy: capY + capR * 0.02,
				rx: capR * 0.8,
				ry: capR * 0.08,
				fill: spotFill,
				'fill-opacity': opacity * 0.55
			});
			// Kubah tudung dengan tepi bawah sedikit cekung.
			out += el('path', {
				d:
					`M${num(capX - capR)} ${num(capY)}` +
					`C${num(capX - capR)} ${num(capY - capH * 0.72)} ` +
					`${num(capX - capR * 0.42)} ${num(capY - capH)} ${num(capX)} ${num(capY - capH)}` +
					`C${num(capX + capR * 0.42)} ${num(capY - capH)} ` +
					`${num(capX + capR)} ${num(capY - capH * 0.72)} ${num(capX + capR)} ${num(capY)}` +
					`Q${num(capX)} ${num(capY + capH * 0.2)} ${num(capX - capR)} ${num(capY)}Z`,
				fill: capFill,
				'fill-opacity': opacity
			});
			// Bintik: sedikit, besar, pipih mengikuti lereng kubah, dan selalu
			// di dalam tudung — bukan taburan bebas.
			const spots = capR > unit * 0.055 ? 4 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 2);
			for (let s = 0; s < spots; s++) {
				// Posisi bintik disebar merata melintasi tudung, tak menumpuk.
				const t = -0.7 + (1.4 * (s + rng())) / spots;
				const domeY = capY - capH * Math.sqrt(Math.max(0, 1 - t * t));
				const rx = capR * lerp(0.09, 0.16, rng()) * (1 - Math.abs(t) * 0.3);
				const ry = rx * 0.6;
				const sx = capX + t * capR;
				const sy = clamp(
					domeY + (capY - domeY) * lerp(0.32, 0.72, rng()),
					domeY + ry + capR * 0.03,
					capY - ry - capR * 0.04
				);
				out += el('ellipse', {
					cx: sx,
					cy: sy,
					rx,
					ry,
					fill: spotFill,
					'fill-opacity': opacity * 0.92,
					transform: `rotate(${num(t * 26)} ${num(sx)} ${num(sy)})`
				});
			}
		};

		// Tiga lapisan dari belakang: kecil dan pudar di jauh, besar dan pekat
		// di depan, masing-masing tumbuh dari gundukan dasar hutannya sendiri.
		for (let layer = 0; layer < 3; layer++) {
			const depth = layer / 2;
			// Lapisan belakang mulai lebih tinggi: tangkai pendek berarti
			// sebaran vertikal datang dari tanahnya, bukan tangkai pilar.
			const groundY = height * lerp(0.6, 1.0, depth);
			// Tudung belakang paling terang di antara warna tudung, depan paling pekat.
			const capFill = byLight[2 - layer];
			const opacity = lerp(0.72, 1, depth);
			// Gundukan dasar hutan bergelombang lembut untuk lapisan ini.
			const bumps = 6;
			let d = `M0 ${num(height)}L0 ${num(groundY)}`;
			for (let b = 0; b < bumps; b++) {
				const x0 = (b / bumps) * width;
				const x1 = ((b + 1) / bumps) * width;
				const crest = groundY - unit * lerp(0.008, 0.035, rng()) * lerp(0.6, 1.3, depth);
				d += `Q${num((x0 + x1) / 2)} ${num(crest)} ${num(x1)} ${num(groundY)}`;
			}
			d += `L${num(width)} ${num(height)}Z`;
			out += el('path', { d, fill: capFill, 'fill-opacity': lerp(0.14, 0.22, depth) });

			const count = Math.max(3, Math.round(density * lerp(1.0, 0.6, depth)));
			const spacing = width / count;
			for (let i = 0; i < count; i++) {
				const baseY = groundY + unit * lerp(-0.012, 0.02, rng());
				const capBase = unit * lerp(0.08, 0.155, depth) * clamp(Math.sqrt(7 / density), 0.62, 1.35);
				const capR = Math.min(capBase * spread * lerp(0.78, 1.18, rng()), width * 0.26);
				// Pusat disebar di zona aman lalu di-clamp: tudung (termasuk
				// condong tangkainya, maks 0,22 capR) tak pernah terkliping tepi.
				const safe = capR * 1.25 + unit * 0.01;
				const baseX = clamp(
					lerp(safe, width - safe, (i + 0.5) / count) + lerp(-0.22, 0.22, rng()) * spacing,
					safe,
					width - safe
				);
				// Panjang tangkai diikat ke lebar tudungnya sendiri, bukan tinggi
				// kanvas: parameter height memetakan rasio tangkai:tudung dari
				// jongkok (0,55×) sampai tinggi (2,1×), bawaan sekitar 1,2×.
				const ratio = lerp(0.55, 2.1, clamp((tall - 0.2) / 0.7, 0, 1));
				const wanted = capR * 2 * ratio * lerp(1.15, 0.95, depth) * lerp(0.72, 1.18, rng());
				const stemH = Math.max(unit * 0.02, Math.min(wanted, baseY - capR * 0.7 - height * 0.03));
				mushroom(baseX, baseY, stemH, capR, capFill, opacity);
				// Anak jamur di kaki induknya sesekali, membentuk rumpun.
				if (rng() < 0.38) {
					const dir = rng() < 0.5 ? -1 : 1;
					const babyR = capR * lerp(0.36, 0.5, rng());
					const babySafe = babyR * 1.25 + unit * 0.01;
					mushroom(
						clamp(baseX + dir * capR * lerp(0.85, 1.25, rng()), babySafe, width - babySafe),
						baseY + unit * 0.008,
						stemH * lerp(0.28, 0.45, rng()),
						babyR,
						capFill,
						opacity
					);
				}
				// Rumput kecil di pangkal tangkai.
				for (let g = 0; g < 3; g++) {
					const gx = baseX + lerp(-1, 1, rng()) * capR * 0.55;
					const gh = unit * lerp(0.018, 0.04, rng()) * lerp(0.7, 1.3, depth);
					const bend = lerp(-1, 1, rng()) * gh * 0.45;
					out += el('path', {
						d:
							`M${num(gx)} ${num(baseY)}Q${num(gx + bend * 0.4)} ${num(baseY - gh * 0.6)} ` +
							`${num(gx + bend)} ${num(baseY - gh)}`,
						fill: 'none',
						stroke: capFill,
						'stroke-width': Math.max(1, unit * 0.004),
						'stroke-linecap': 'round',
						'stroke-opacity': opacity * 0.8
					});
				}
			}
		}
		return out;
	}
};

export default mushroomCaps;
