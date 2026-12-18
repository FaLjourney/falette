import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 35, step: 1, default: 18 };
const SIZE: NumberParamDef = { type: 'number', min: 0.45, max: 1, step: 0.05, default: 0.78 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilih warna tergelap. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Metronom mekanik berulang dalam grid berselang-seling: badan trapesium
 * berpelat skala tempo, pendulum miring berayun mengikuti gelombang fase
 * dari seed sehingga barisan tetangga berayun berlawanan seperti ritme
 * yang merambat. Busur putus-putus di belakang pendulum menandai rentang
 * ayunannya; pemberat gesernya berhenti di ketinggian berbeda-beda.
 */
const metronome: PatternModule = {
	id: 'metronome',
	name: 'Metronome',
	category: 'geometry',
	params: { angle: ANGLE, size: SIZE, spread: SPREAD },
	// Lebih rapat, lebih besar, dan ayunan lebih miring supaya trapesium
	// serta pendulumnya tetap terbaca di thumbnail pemilih.
	thumbParams: { angle: 24, size: 0.9, spread: 0.8 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const angle = (clamp(Number(params.angle), ANGLE.min, ANGLE.max) * Math.PI) / 180;
		const size = clamp(Number(params.size), SIZE.min, SIZE.max);
		const spread = clamp(Number(params.spread), SPREAD.min, SPREAD.max);

		// Seed: fase awal gelombang ayunan dan rotasi warna badan.
		const phase0 = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);

		// Warna tergelap jadi batang, skala, dan garis tepi: pelat depan
		// memakai warna latar, jadi ketiganya selalu kontras di kedua varian
		// dan badan yang sewarna latar tetap terbaca dari garis tepinya.
		const darkest = [...colors].sort((a, b) => luminance(a) - luminance(b))[0];

		// Jarak antar metronom dari sisi terpendek kanvas, dibatasi supaya
		// kanvas sangat lebar/tinggi tidak meledakkan jumlah elemen.
		const unit = Math.min(width, height);
		const pitchX = Math.max(unit * 0.34 * spread, width / 12, height / (11 * 1.28));
		const pitchY = pitchX * 1.28;
		const cols = Math.ceil(width / pitchX) + 1;
		const rows = Math.ceil(height / pitchY) + 1;
		const originX = (width - (cols - 1) * pitchX) / 2;
		const originY = (height - (rows - 1) * pitchY) / 2;

		const bodyH = pitchY * 0.88 * size;
		const baseW = bodyH * 0.72;
		const topW = baseW * 0.42;
		const edge = clamp(baseW * 0.022, 1, 3.5);

		let out = el('rect', { width, height, fill: background });

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Ritme seed per metronom: goyangan fase, posisi pemberat,
				// dan sesekali ketukan aksen dengan pemberat lebih besar.
				const jitter = (rng() - 0.5) * 0.7;
				const bobAt = 0.6 + rng() * 0.32;
				const accent = rng() < 0.18;

				const cx = originX + col * pitchX + (row % 2 === 0 ? 0 : pitchX / 2);
				const baseY = originY + row * pitchY + bodyH / 2;
				const topY = baseY - bodyH;
				const index = row * cols + col;
				const bodyFill = colors[(index + colorOffset) % COLORS];
				const bobFill = colors[(index + colorOffset + 2) % COLORS];

				// Bayangan alas dan alas (plinth) yang lebih lebar dari badan.
				out += el('ellipse', {
					cx,
					cy: baseY + bodyH * 0.035,
					rx: baseW * 0.58,
					ry: Math.max(1.5, bodyH * 0.032),
					fill: '#000000',
					'fill-opacity': 0.14
				});
				out += el('rect', {
					x: cx - baseW * 0.56,
					y: baseY - bodyH * 0.045,
					width: baseW * 1.12,
					height: bodyH * 0.075,
					rx: bodyH * 0.018,
					fill: darkest
				});

				// Badan trapesium: lebar di dasar, menyempit ke atas.
				out += el('polygon', {
					points:
						`${num(cx - baseW / 2)},${num(baseY)} ${num(cx + baseW / 2)},${num(baseY)} ` +
						`${num(cx + topW / 2)},${num(topY)} ${num(cx - topW / 2)},${num(topY)}`,
					fill: bodyFill,
					stroke: darkest,
					'stroke-width': edge,
					'stroke-opacity': 0.55,
					'stroke-linejoin': 'round'
				});
				// Tutup atas kecil tempat batang pendulum keluar.
				out += el('rect', {
					x: cx - topW * 0.62,
					y: topY - bodyH * 0.028,
					width: topW * 1.24,
					height: bodyH * 0.045,
					rx: bodyH * 0.014,
					fill: darkest
				});

				// Pelat depan sewarna latar, mengikuti kemiringan badan.
				const plateBaseW = baseW * 0.74;
				const plateTopW = topW * 0.72;
				const plateBaseY = baseY - bodyH * 0.07;
				const plateTopY = topY + bodyH * 0.09;
				out += el('polygon', {
					points:
						`${num(cx - plateBaseW / 2)},${num(plateBaseY)} ` +
						`${num(cx + plateBaseW / 2)},${num(plateBaseY)} ` +
						`${num(cx + plateTopW / 2)},${num(plateTopY)} ` +
						`${num(cx - plateTopW / 2)},${num(plateTopY)}`,
					fill: background,
					'fill-opacity': 0.94
				});

				// Skala tempo: garis-garis mendatar di kedua sisi celah tengah,
				// makin panjang tiap tiga tingkat, menyempit mengikuti pelat.
				let ticks = '';
				for (let level = 0; level < 6; level++) {
					const t = 0.16 + level * 0.145;
					const y = plateBaseY - (plateBaseY - plateTopY) * t;
					const half = (plateBaseW + (plateTopW - plateBaseW) * t) / 2;
					const len = half * (level % 3 === 2 ? 0.78 : 0.5);
					ticks += `M${num(cx - len)} ${num(y)}H${num(cx - half * 0.14)}`;
					ticks += `M${num(cx + half * 0.14)} ${num(y)}H${num(cx + len)}`;
				}
				out += el('path', {
					d: ticks,
					fill: 'none',
					stroke: darkest,
					'stroke-width': clamp(edge * 0.8, 0.8, 2.5),
					'stroke-opacity': 0.5,
					'stroke-linecap': 'round'
				});

				// Pendulum: poros dekat dasar, batang menjulang melewati tutup
				// atas, miring mengikuti gelombang fase antar tetangga.
				const pivotY = baseY - bodyH * 0.13;
				const rodLen = bodyH * 1.04;
				const theta = angle * Math.sin(phase0 + col * 1.05 - row * 1.9 + jitter);
				const dirX = Math.sin(theta);
				const dirY = -Math.cos(theta);
				const tipX = cx + dirX * rodLen;
				const tipY = pivotY + dirY * rodLen;

				// Celah tengah pelat dan busur rentang ayunan di belakang batang.
				out += el('line', {
					x1: cx,
					y1: pivotY,
					x2: cx,
					y2: plateTopY + bodyH * 0.02,
					stroke: darkest,
					'stroke-width': clamp(edge * 1.1, 1, 3),
					'stroke-opacity': 0.22,
					'stroke-linecap': 'round'
				});
				if (angle > 0.01) {
					const arcR = rodLen * 0.97;
					const ax = cx - Math.sin(angle) * arcR;
					const ay = pivotY - Math.cos(angle) * arcR;
					const bx = cx + Math.sin(angle) * arcR;
					out += el('path', {
						d: `M${num(ax)} ${num(ay)}A${num(arcR)} ${num(arcR)} 0 0 1 ` + `${num(bx)} ${num(ay)}`,
						fill: 'none',
						stroke: bobFill,
						'stroke-width': clamp(edge, 1, 3),
						'stroke-opacity': 0.45,
						'stroke-dasharray': `${num(bodyH * 0.035)} ${num(bodyH * 0.03)}`,
						'stroke-linecap': 'round'
					});
					for (const endX of [ax, bx]) {
						out += el('circle', {
							cx: endX,
							cy: ay,
							r: clamp(baseW * 0.032, 1.2, 4),
							fill: bobFill,
							'fill-opacity': 0.65
						});
					}
				}

				out += el('line', {
					x1: cx,
					y1: pivotY,
					x2: tipX,
					y2: tipY,
					stroke: darkest,
					'stroke-width': clamp(baseW * 0.035, 1.4, 5),
					'stroke-linecap': 'round'
				});

				// Pemberat geser: trapesium kecil tegak lurus batang, posisinya
				// dari seed (makin tinggi, makin lambat temponya).
				const bobCx = cx + dirX * rodLen * bobAt;
				const bobCy = pivotY + dirY * rodLen * bobAt;
				const bobHalfW = baseW * (accent ? 0.2 : 0.155);
				const bobHalfH = bodyH * (accent ? 0.062 : 0.05);
				const perpX = -dirY;
				const perpY = dirX;
				const corner = (along: number, across: number, taper: number) =>
					`${num(bobCx + dirX * along + perpX * across * taper)},` +
					`${num(bobCy + dirY * along + perpY * across * taper)}`;
				out += el('polygon', {
					points: [
						corner(bobHalfH, -bobHalfW, 0.78),
						corner(bobHalfH, bobHalfW, 0.78),
						corner(-bobHalfH, bobHalfW, 1),
						corner(-bobHalfH, -bobHalfW, 1)
					].join(' '),
					fill: bobFill,
					stroke: darkest,
					'stroke-width': edge * 0.8,
					'stroke-opacity': 0.6,
					'stroke-linejoin': 'round'
				});

				// Poros pendulum dan ujung batang.
				out += el('circle', {
					cx,
					cy: pivotY,
					r: clamp(baseW * 0.06, 1.8, 7),
					fill: darkest
				});
				out += el('circle', {
					cx,
					cy: pivotY,
					r: clamp(baseW * 0.026, 0.9, 3),
					fill: background
				});
				out += el('circle', {
					cx: tipX,
					cy: tipY,
					r: clamp(baseW * 0.034, 1.2, 4.5),
					fill: darkest
				});
			}
		}
		return out;
	}
};

export default metronome;
