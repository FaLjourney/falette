import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 24, max: 64, step: 4, default: 40 };
const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1, step: 0.05, default: 0.9 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };

const COLORS = 5;
// Aturan elementer yang tumbuh menarik dari segelintir sel awal:
// 30/54/110 kacau, 90/150 fraktal segitiga, 18 jarang.
const RULES = [30, 54, 90, 110, 150, 18];

/** Rows of cells grown by a simple neighbour rule, like Rule 30 (catalog math). */
const cellularAutomata: PatternModule = {
	id: 'cellular-automata',
	name: 'Cellular Automata',
	category: 'math',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Sel besar di thumbnail supaya struktur aturannya terbaca, bukan derau piksel.
	thumbParams: { density: 26, size: 0.92, spread: 0.45 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const cell = width / cols;
		const rows = Math.ceil(height / cell);
		// Seed: aturan yang dipakai, putaran urutan warna, dan sel awal acak.
		const rule = RULES[Math.floor(rng() * RULES.length)];
		const colorOffset = Math.floor(rng() * COLORS);
		const centre = Math.floor(cols / 2);
		const reach = cols * (0.04 + 0.46 * spread);
		let row = new Array<boolean>(cols).fill(false);
		for (let col = 0; col < cols; col++) {
			const draw = rng();
			if (Math.abs(col - centre) <= reach && draw < spread * 0.35) row[col] = true;
		}
		// Sel penjamin: tengah selalu hidup, dan sepasang sel pendamping yang
		// menjauh mengikuti spread, jadi spread 0 murni satu sel awal.
		row[centre] = true;
		const offset = Math.round(spread * cols * 0.38);
		if (offset > 0) {
			row[Math.max(0, centre - offset)] = true;
			row[Math.min(cols - 1, centre + offset)] = true;
		}
		const inset = (cell * (1 - size)) / 2;
		const cellH = cell * size;
		// Warna mengikuti pita baris (dua belas pita mengitari lima warna),
		// bukan per sel, supaya polanya terbaca berlapis, bukan confetti.
		const bandRows = Math.max(3, Math.round(rows / 12));
		// Run sel hidup sebaris digabung, lalu semua run sewarna jadi satu
		// path: total elemen selalu di bawah tujuh berapa pun rapatnya.
		const paths: string[] = Array.from({ length: COLORS }, () => '');
		for (let r = 0; r < rows; r++) {
			const band = (Math.floor(r / bandRows) + colorOffset) % COLORS;
			const y = r * cell + inset;
			let col = 0;
			while (col < cols) {
				if (!row[col]) {
					col++;
					continue;
				}
				const start = col;
				while (col < cols && row[col]) col++;
				const x = start * cell + inset;
				const w = (col - start) * cell - inset * 2;
				paths[band] += `M${num(x)} ${num(y)}h${num(w)}v${num(cellH)}h${num(-w)}Z`;
			}
			const next = new Array<boolean>(cols);
			for (let c = 0; c < cols; c++) {
				const left = row[(c + cols - 1) % cols] ? 4 : 0;
				const mid = row[c] ? 2 : 0;
				const right = row[(c + 1) % cols] ? 1 : 0;
				next[c] = ((rule >> (left + mid + right)) & 1) === 1;
			}
			row = next;
		}
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (paths[i]) out += el('path', { d: paths[i], fill: colors[i] });
		}
		return out;
	}
};

export default cellularAutomata;
