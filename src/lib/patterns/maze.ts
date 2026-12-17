import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 18, step: 1, default: 9 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.05,
	max: 0.5,
	step: 0.05,
	default: 0.2
};
// Sebaran: fraksi dinding dalam tambahan yang dibuka, jadi labirin
// mendapat jalan pintas/lingkaran dan terasa lebih lapang.
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 0.6, step: 0.05, default: 0.1 };

const COLORS = 5;

/** Random maze walls filling the field, coloured in diagonal bands. */
const maze: PatternModule = {
	id: 'maze',
	name: 'Maze',
	category: 'math',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Sel besar dan dinding tebal di thumbnail supaya labirinnya terbaca.
	thumbParams: { density: 6, thickness: 0.24 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		// Sel hampir persegi mengikuti sisi pendek, lalu direntangkan
		// sedikit supaya bidang potret maupun lanskap terisi penuh.
		const cell = Math.min(width, height) / density;
		const cols = Math.max(2, Math.ceil(width / cell));
		const rows = Math.max(2, Math.ceil(height / cell));
		const cellW = width / cols;
		const cellH = height / rows;

		// Dinding vertikal vWall[row][col] di kiri sel (col 0..cols),
		// dinding horizontal hWall[row][col] di atas sel (row 0..rows).
		const vWall = Array.from({ length: rows }, () => Array<boolean>(cols + 1).fill(true));
		const hWall = Array.from({ length: rows + 1 }, () => Array<boolean>(cols).fill(true));

		// Seed: kolom pintu masuk/keluar dan urutan penelusuran labirin.
		const entrance = Math.floor(rng() * cols);
		const exit = Math.floor(rng() * cols);

		// Penelusuran mendalam acak (recursive backtracker): mengukir
		// satu pohon jalan yang menjangkau semua sel tanpa lingkaran.
		const visited = new Uint8Array(cols * rows);
		const stack = [entrance];
		visited[entrance] = 1;
		while (stack.length > 0) {
			const current = stack[stack.length - 1];
			const col = current % cols;
			const row = Math.floor(current / cols);
			const neighbours: number[] = [];
			if (col > 0 && !visited[current - 1]) neighbours.push(current - 1);
			if (col < cols - 1 && !visited[current + 1]) neighbours.push(current + 1);
			if (row > 0 && !visited[current - cols]) neighbours.push(current - cols);
			if (row < rows - 1 && !visited[current + cols]) neighbours.push(current + cols);
			if (neighbours.length === 0) {
				stack.pop();
				continue;
			}
			const next = neighbours[Math.floor(rng() * neighbours.length)];
			if (next === current - 1) vWall[row][col] = false;
			else if (next === current + 1) vWall[row][col + 1] = false;
			else if (next === current - cols) hWall[row][col] = false;
			else hWall[row + 1][col] = false;
			visited[next] = 1;
			stack.push(next);
		}

		// Buka sebagian dinding dalam tersisa sesuai sebaran.
		for (let row = 0; row < rows; row++)
			for (let col = 1; col < cols; col++)
				if (vWall[row][col] && rng() < spread) vWall[row][col] = false;
		for (let row = 1; row < rows; row++)
			for (let col = 0; col < cols; col++)
				if (hWall[row][col] && rng() < spread) hWall[row][col] = false;

		hWall[0][entrance] = false;
		hWall[rows][exit] = false;

		// Semua segmen dinding digabung jadi satu path per warna, jadi
		// jumlah elemen tetap kecil berapa pun kepadatannya. Warna
		// mengikuti pita diagonal dari titik tengah segmen.
		const paths = Array<string>(COLORS).fill('');
		const band = (x: number, y: number) =>
			Math.min(COLORS - 1, Math.floor(((x / width + y / height) / 2) * COLORS));
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col <= cols; col++) {
				if (!vWall[row][col]) continue;
				const x = col * cellW;
				const y = row * cellH;
				paths[band(x, y + cellH / 2)] += `M${num(x)} ${num(y)}L${num(x)} ${num(y + cellH)}`;
			}
		}
		for (let row = 0; row <= rows; row++) {
			for (let col = 0; col < cols; col++) {
				if (!hWall[row][col]) continue;
				const x = col * cellW;
				const y = row * cellH;
				paths[band(x + cellW / 2, y)] += `M${num(x)} ${num(y)}L${num(x + cellW)} ${num(y)}`;
			}
		}

		const strokeWidth = Math.max(1, Math.min(cellW, cellH) * thickness);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (paths[i] === '') continue;
			out += el('path', {
				d: paths[i],
				fill: 'none',
				stroke: colors[i],
				'stroke-width': strokeWidth,
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default maze;
