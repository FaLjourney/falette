import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 180, step: 5, default: 45 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;

/** Triangle wave in [0, 1]: sharp valleys and ridges, like a crease. */
const fold = (t: number) => Math.abs(t - Math.floor(t) - 0.5) * 2;

interface Vertex {
	x: number;
	y: number;
	z: number;
}

interface Facet {
	points: string;
	brightness: number;
}

/** Large triangular facets shaded light-to-dark like folded paper. */
const origami: PatternModule = {
	id: 'origami',
	name: 'Origami',
	category: 'geometry',
	params: { density: DENSITY, angle: ANGLE, amplitude: AMPLITUDE },
	// Bidang besar di thumbnail supaya lipatannya terbaca.
	thumbParams: { density: 4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const amplitude = Number(params.amplitude);
		// Baris mengikuti rasio sisi supaya bidangnya kurang lebih bujur
		// sangkar di potret maupun lanskap; batas atas menjaga elemen < 4000.
		const rows = Math.max(
			3,
			Math.min(Math.round((cols * height) / width), Math.floor(1800 / cols))
		);
		const cellW = width / cols;
		const cellH = height / rows;

		// Seed: arah garis lipatan dan fase kedua gelombang lipatan.
		const crease = rng() * Math.PI;
		const phaseA = rng();
		const phaseB = rng();
		const cos = Math.cos(crease);
		const sin = Math.sin(crease);

		// Titik grid dalam satuan sel; z adalah tinggi lipatan semu.
		const vertices: Vertex[][] = [];
		for (let j = 0; j <= rows; j++) {
			const row: Vertex[] = [];
			for (let i = 0; i <= cols; i++) {
				// Seed: geseran tiap titik dalam, diskalakan amplitude.
				const jx = (rng() * 2 - 1) * 0.22 * amplitude;
				const jy = (rng() * 2 - 1) * 0.22 * amplitude;
				const interior = i > 0 && i < cols && j > 0 && j < rows;
				const u = i * cos + j * sin;
				const v = -i * sin + j * cos;
				row.push({
					x: i + (interior ? jx : 0),
					y: j + (interior ? jy : 0),
					z: amplitude * 1.6 * (fold(u * 0.45 + phaseA) + 0.65 * fold(v * 0.45 + phaseB))
				});
			}
			vertices.push(row);
		}

		// Arah cahaya dari angle; bidang yang menghadap cahaya lebih terang.
		const lightAngle = (Number(params.angle) * Math.PI) / 180;
		const light = { x: Math.cos(lightAngle) * 0.8, y: Math.sin(lightAngle) * 0.8, z: 0.6 };

		const facets: Facet[] = [];
		const addFacet = (a: Vertex, b: Vertex, c: Vertex) => {
			const ux = b.x - a.x;
			const uy = b.y - a.y;
			const uz = b.z - a.z;
			const vx = c.x - a.x;
			const vy = c.y - a.y;
			const vz = c.z - a.z;
			let nx = uy * vz - uz * vy;
			let ny = uz * vx - ux * vz;
			let nz = ux * vy - uy * vx;
			if (nz < 0) {
				nx = -nx;
				ny = -ny;
				nz = -nz;
			}
			const len = Math.hypot(nx, ny, nz) || 1;
			const brightness = (nx * light.x + ny * light.y + nz * light.z) / len;
			const points = [a, b, c].map((p) => `${num(p.x * cellW)},${num(p.y * cellH)}`).join(' ');
			facets.push({ points, brightness });
		};

		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const tl = vertices[j][i];
				const tr = vertices[j][i + 1];
				const bl = vertices[j + 1][i];
				const br = vertices[j + 1][i + 1];
				// Diagonal mengikuti punggungan yang lebih tinggi, jadi
				// lipatannya menyambung antar sel, bukan acak per sel.
				if (tl.z + br.z >= tr.z + bl.z) {
					addFacet(tl, tr, br);
					addFacet(tl, br, bl);
				} else {
					addFacet(tl, tr, bl);
					addFacet(tr, br, bl);
				}
			}
		}

		// Warna menurut peringkat kecerahan: kelima warna selalu terpakai
		// dan bidang bersebelahan yang beda arah jadi beda terang-gelap.
		const order = facets
			.map((facet, index) => ({ brightness: facet.brightness, index }))
			.sort((a, b) => a.brightness - b.brightness);
		const shade = new Array<number>(facets.length);
		order.forEach((entry, rank) => {
			shade[entry.index] = Math.min(COLORS - 1, Math.floor((rank / facets.length) * COLORS));
		});

		let out = el('rect', { width, height, fill: background });
		facets.forEach((facet, index) => {
			out += el('polygon', { points: facet.points, fill: colors[shade[index]] });
		});
		return out;
	}
};

export default origami;
