import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.15, max: 1, step: 0.05, default: 0.7 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
// Satu lajur lebar, satu garis tipis, sisanya di antara: ritme kain kotak-kotak.
const WIDTHS = [1.05, 0.38, 0.7, 0.5, 0.85];

interface Band {
	slot: number;
	width: number;
	color: string;
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Urutan lajur satu sumbu: lebar, warna, dan celah antar lajur dari seed. */
function makeBands(rng: () => number, colors: readonly string[]): Band[] {
	const widths = shuffled(WIDTHS, rng);
	const order = shuffled(
		colors.map((_, i) => i),
		rng
	);
	return widths.map((width, i) => ({
		slot: width + 0.18 + rng() * 0.42,
		width,
		color: colors[order[i]]
	}));
}

/** Lajur tegak dan mendatar tembus pandang saling menimpa, seperti kain kotak-kotak. */
const plaid: PatternModule = {
	id: 'plaid',
	name: 'Plaid',
	category: 'tiles-textiles',
	params: { density: DENSITY, thickness: THICKNESS, softness: SOFTNESS },
	// Lajur lebih besar dan tebal di thumbnail supaya kotaknya terbaca.
	thumbParams: { density: 4, thickness: 0.85 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const unit = Math.min(width, height) / Number(params.density);
		const thickness = Number(params.thickness);
		const opacity = 0.88 - 0.5 * Number(params.softness);
		let out = el('rect', { width, height, fill: background });
		// Seed: urutan dan geseran lajur tegak, lalu lajur mendatar.
		for (const vertical of [true, false]) {
			const bands = makeBands(rng, colors);
			const period = bands.reduce((sum, band) => sum + band.slot, 0);
			const extent = vertical ? width : height;
			let pos = -rng() * period * unit;
			for (let i = 0; pos < extent; i++) {
				const band = bands[i % bands.length];
				const stripe = band.width * unit * thickness;
				const start = pos + (band.slot * unit - stripe) / 2;
				if (start + stripe > 0 && start < extent) {
					out += vertical
						? el('rect', {
								x: start,
								y: 0,
								width: stripe,
								height,
								fill: band.color,
								opacity
							})
						: el('rect', {
								x: 0,
								y: start,
								width,
								height: stripe,
								fill: band.color,
								opacity
							});
				}
				pos += band.slot * unit;
			}
		}
		return out;
	}
};

export default plaid;
