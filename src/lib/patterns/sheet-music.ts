import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 10, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1.3, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.55, max: 0.98, step: 0.01, default: 0.86 };

const COLORS = 4;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type NoteKind = 'quarter' | 'eighth' | 'half' | 'dotted';

interface RhythmNote {
	/** Posisi dalam birama, dalam satuan ketukan (0–4). */
	offset: number;
	kind: NoteKind;
}

/**
 * Pola ritme satu birama 4/4. Not seperdelapan selalu berpasangan dalam
 * satu ketukan supaya bisa disambung balok seperti notasi sungguhan.
 */
const RHYTHMS: RhythmNote[][] = [
	[
		{ offset: 0, kind: 'quarter' },
		{ offset: 1, kind: 'quarter' },
		{ offset: 2, kind: 'quarter' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'quarter' },
		{ offset: 1, kind: 'quarter' },
		{ offset: 2, kind: 'quarter' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'eighth' },
		{ offset: 0.5, kind: 'eighth' },
		{ offset: 1, kind: 'quarter' },
		{ offset: 2, kind: 'quarter' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'quarter' },
		{ offset: 1, kind: 'eighth' },
		{ offset: 1.5, kind: 'eighth' },
		{ offset: 2, kind: 'quarter' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'quarter' },
		{ offset: 1, kind: 'quarter' },
		{ offset: 2, kind: 'eighth' },
		{ offset: 2.5, kind: 'eighth' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'half' },
		{ offset: 2, kind: 'quarter' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'quarter' },
		{ offset: 1, kind: 'quarter' },
		{ offset: 2, kind: 'half' }
	],
	[
		{ offset: 0, kind: 'eighth' },
		{ offset: 0.5, kind: 'eighth' },
		{ offset: 1, kind: 'eighth' },
		{ offset: 1.5, kind: 'eighth' },
		{ offset: 2, kind: 'quarter' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'quarter' },
		{ offset: 1, kind: 'quarter' },
		{ offset: 2, kind: 'eighth' },
		{ offset: 2.5, kind: 'eighth' },
		{ offset: 3, kind: 'eighth' },
		{ offset: 3.5, kind: 'eighth' }
	],
	[
		{ offset: 0, kind: 'dotted' },
		{ offset: 1.5, kind: 'eighth' },
		{ offset: 2, kind: 'half' }
	],
	[
		{ offset: 0, kind: 'dotted' },
		{ offset: 1.5, kind: 'eighth' },
		{ offset: 2, kind: 'quarter' },
		{ offset: 3, kind: 'quarter' }
	],
	[
		{ offset: 0, kind: 'half' },
		{ offset: 2, kind: 'half' }
	]
];

interface Note {
	x: number;
	y: number;
	/** Posisi diatonis: 0 = garis teratas, 8 = garis terbawah, setengah spasi per langkah. */
	step: number;
	kind: NoteKind;
	fill: string;
	accidental: 'sharp' | 'flat' | null;
	/** Indeks pasangan balok; not seperdelapan berpasangan berbagi nilai yang sama. */
	beam: number;
}

/**
 * Partitur: paranada lima garis berulang dengan kunci G stilasi, garis
 * birama, dan melodi acak-seed yang berjalan langkah demi langkah.
 * Kepala not miring, tangkai mengikuti aturan garis tengah (di atasnya
 * tangkai turun di kiri, di bawahnya naik di kanan), not seperdelapan
 * berpasangan disambung balok, not setengah berkepala kosong, dan not
 * di luar paranada mendapat garis bantu.
 */
const sheetMusic: PatternModule = {
	id: 'sheet-music',
	name: 'Sheet Music',
	category: 'lines-flow',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Paranada lebih sedikit dan not lebih besar supaya lima garis dan
	// kepala notnya tetap terbaca di thumbnail pemilih.
	thumbParams: { density: 4, size: 1.15, spread: 0.92 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);

		// Seed: nada awal melodi dan rotasi warna birama.
		let step = 2 + Math.floor(rng() * 5);
		const colorOffset = Math.floor(rng() * (COLORS - 1));

		// Jumlah paranada mengikuti rasio layar supaya jarak antarparanada
		// mirip di potret maupun lanskap; density mengendalikan kerapatannya.
		const rows = clamp(Math.round(density * clamp(height / width, 0.8, 2.2)), 2, 24);
		const spanH = height * spread;
		const pitch = spanH / rows;
		const firstCenter = (height - spanH) / 2 + pitch / 2;
		// u = jarak antar garis paranada. Dibatasi lebar supaya kanvas
		// sangat tinggi-sempit tidak menghasilkan not raksasa.
		const u = Math.min(pitch * 0.135, width / 34);

		const marginX = (width * (1 - spread)) / 2;
		const staffLeft = marginX;
		const staffRight = width - marginX;
		const notesLeft = staffLeft + 2.45 * u;
		const notesRight = staffRight - 0.9 * u;
		const area = Math.max(notesRight - notesLeft, 8 * u);
		// Birama per baris dari lebar yang tersedia (satu ketukan ±3,8u),
		// dibatasi anggaran total supaya elemen tetap jauh di bawah 3000
		// pada rasio ekstrem sekalipun.
		const barsPerRow = clamp(Math.round(area / (15.2 * u)), 2, Math.max(2, Math.floor(130 / rows)));
		const slotW = area / (barsPerRow * 4);

		const headRx = 0.7 * u * size;
		const headRy = 0.5 * u * size;
		const stemLen = 3.1 * u * size;
		const stemW = Math.max(1, 0.13 * u * size);
		const lineH = Math.max(1, 0.09 * u);
		const ink = colors[0];

		let out = el('rect', { width, height, fill: background });
		let globalBar = 0;
		let beamId = 0;

		for (let row = 0; row < rows; row++) {
			const cy = firstCenter + row * pitch;
			const staffTop = cy - 2 * u;

			// Lima garis paranada.
			for (let line = 0; line < 5; line++) {
				out += el('rect', {
					x: staffLeft,
					y: staffTop + line * u - lineH / 2,
					width: staffRight - staffLeft,
					height: lineH,
					fill: ink,
					'fill-opacity': 0.75
				});
			}
			// Garis birama awal (tebal-tipis), antarbirama, dan akhir (tipis-tebal).
			const barline = (x: number, w: number) =>
				el('rect', { x, y: staffTop, width: w, height: 4 * u, fill: ink, 'fill-opacity': 0.75 });
			out += barline(staffLeft, Math.max(1.5, 0.2 * u));
			out += barline(staffLeft + 0.34 * u, Math.max(1, 0.08 * u));
			for (let bar = 1; bar < barsPerRow; bar++) {
				out += barline(
					notesLeft + bar * 4 * slotW - Math.max(1, 0.08 * u) / 2,
					Math.max(1, 0.08 * u)
				);
			}
			out += barline(staffRight - 0.48 * u, Math.max(1, 0.08 * u));
			out += barline(staffRight - 0.24 * u, Math.max(1.5, 0.24 * u));

			// Kunci G stilasi: lengkung S yang melingkari garis G
			// (garis kedua dari bawah) plus tulang tegak berekor kait.
			const cx = staffLeft + 1.25 * u;
			const pt = (dx: number, dy: number) => `${num(cx + dx * u)} ${num(cy + dy * u)}`;
			const clefStroke = {
				fill: 'none',
				stroke: ink,
				'stroke-width': Math.max(1.2, 0.16 * u),
				'stroke-linecap': 'round',
				'stroke-opacity': 0.9
			};
			out += el('path', {
				d:
					`M ${pt(0.18, -2.85)} C ${pt(-0.62, -2)} ${pt(-0.58, -1.05)} ${pt(0.02, -0.25)} ` +
					`C ${pt(0.62, 0.55)} ${pt(0.68, 1.15)} ${pt(0.3, 1.55)} ` +
					`C ${pt(-0.05, 1.92)} ${pt(-0.68, 1.72)} ${pt(-0.66, 1.18)} ` +
					`C ${pt(-0.64, 0.68)} ${pt(-0.05, 0.48)} ${pt(0.28, 0.82)}`,
				...clefStroke
			});
			out += el('path', {
				d:
					`M ${pt(0.18, -2.85)} C ${pt(0.3, -1.6)} ${pt(0.22, -0.2)} ${pt(0.1, 1.2)} ` +
					`C ${pt(0.02, 2.1)} ${pt(-0.1, 2.75)} ${pt(-0.48, 2.78)} ` +
					`C ${pt(-0.82, 2.8)} ${pt(-0.85, 2.35)} ${pt(-0.55, 2.22)}`,
				...clefStroke
			});

			// Susun not baris ini: melodi berjalan terus dari baris sebelumnya.
			const notes: Note[] = [];
			for (let bar = 0; bar < barsPerRow; bar++) {
				const rhythm = RHYTHMS[Math.floor(rng() * RHYTHMS.length)];
				const fill = colors[1 + ((globalBar + colorOffset) % (COLORS - 1))];
				globalBar++;
				for (const item of rhythm) {
					// Langkah melodi: kebanyakan tetangga, sesekali lompatan,
					// ditarik kembali ke tengah paranada di tepinya.
					const roll = rng();
					let move = 0;
					if (roll >= 0.18 && roll < 0.62) move = rng() < 0.5 ? -1 : 1;
					else if (roll >= 0.62 && roll < 0.86) move = rng() < 0.5 ? -2 : 2;
					else if (roll >= 0.86) move = (rng() < 0.5 ? -1 : 1) * (3 + Math.floor(rng() * 2));
					if (step <= 0 && move < 0) move = -move;
					if (step >= 8 && move > 0) move = -move;
					step = clamp(step + move, -2, 10);
					const isEighth = item.kind === 'eighth';
					// Not seperdelapan digeser ke tepi ketukannya, not lain di tengah.
					const frac = isEighth ? (item.offset % 1 === 0 ? 0.26 : 0.74) : 0.5;
					const slot = bar * 4 + Math.floor(item.offset);
					notes.push({
						x: notesLeft + (slot + frac) * slotW,
						y: cy + ((step - 4) * u) / 2,
						step,
						kind: item.kind,
						fill,
						accidental: rng() < 0.1 ? (rng() < 0.6 ? 'sharp' : 'flat') : null,
						beam: isEighth ? beamId + Math.floor(item.offset) : -1
					});
				}
				beamId += 4;
			}

			// Arah tangkai: di atas garis tengah turun, di bawahnya naik.
			// Pasangan berbalok mengikuti rata-rata kedua nadanya.
			const stemUp = notes.map((note) => note.step >= 4);
			for (let i = 0; i + 1 < notes.length; i++) {
				if (notes[i].beam >= 0 && notes[i].beam === notes[i + 1].beam) {
					const up = (notes[i].step + notes[i + 1].step) / 2 >= 4;
					stemUp[i] = up;
					stemUp[i + 1] = up;
				}
			}
			const stemX = (note: Note, up: boolean) => note.x + (up ? headRx * 0.86 : -headRx * 0.86);
			const stemTip = notes.map((note, i) => note.y + (stemUp[i] ? -stemLen : stemLen));
			// Ujung tangkai pasangan balok diratakan mengikuti kemiringan melodi.
			for (let i = 0; i + 1 < notes.length; i++) {
				if (notes[i].beam >= 0 && notes[i].beam === notes[i + 1].beam) {
					const up = stemUp[i];
					const base = up
						? Math.min(notes[i].y, notes[i + 1].y) - stemLen
						: Math.max(notes[i].y, notes[i + 1].y) + stemLen;
					const slope = clamp((notes[i + 1].y - notes[i].y) * 0.3, -0.8 * u, 0.8 * u);
					stemTip[i] = base - slope / 2;
					stemTip[i + 1] = base + slope / 2;
				}
			}

			// Tangkai.
			notes.forEach((note, i) => {
				const x = stemX(note, stemUp[i]);
				out += el('rect', {
					x: x - stemW / 2,
					y: Math.min(note.y, stemTip[i]),
					width: stemW,
					height: Math.abs(stemTip[i] - note.y),
					fill: note.fill
				});
			});
			// Balok pasangan seperdelapan dan bendera seperdelapan tunggal
			// (yang mengikuti not bertitik).
			const beamT = Math.max(1.5, 0.34 * u * size);
			for (let i = 0; i < notes.length; i++) {
				const note = notes[i];
				if (note.kind !== 'eighth') continue;
				const up = stemUp[i];
				const paired = i + 1 < notes.length && notes[i + 1].beam === note.beam;
				if (paired) {
					const next = notes[i + 1];
					const x1 = stemX(note, up);
					const x2 = stemX(next, up);
					const y1 = stemTip[i];
					const y2 = stemTip[i + 1];
					const inner = up ? beamT : -beamT;
					out += el('polygon', {
						points:
							`${num(x1 - stemW / 2)},${num(y1)} ${num(x2 + stemW / 2)},${num(y2)} ` +
							`${num(x2 + stemW / 2)},${num(y2 + inner)} ${num(x1 - stemW / 2)},${num(y1 + inner)}`,
						fill: note.fill
					});
					i++;
				} else {
					// Bendera melengkung ke kanan dari ujung tangkai.
					const x = stemX(note, up) + stemW / 2;
					const tip = stemTip[i];
					const dir = up ? 1 : -1;
					const f = u * size;
					out += el('path', {
						d:
							`M ${num(x)} ${num(tip)} ` +
							`C ${num(x + 0.9 * f)} ${num(tip + dir * 0.35 * f)} ` +
							`${num(x + 0.95 * f)} ${num(tip + dir * 1.15 * f)} ` +
							`${num(x + 0.15 * f)} ${num(tip + dir * 1.75 * f)} ` +
							`C ${num(x + 0.55 * f)} ${num(tip + dir * 1.05 * f)} ` +
							`${num(x + 0.35 * f)} ${num(tip + dir * 0.55 * f)} ` +
							`${num(x)} ${num(tip + dir * 0.75 * f)} Z`,
						fill: note.fill
					});
				}
			}

			// Garis bantu, aksidental, kepala not, dan titik not bertitik.
			for (const note of notes) {
				if (note.step <= -2 || note.step >= 10) {
					out += el('rect', {
						x: note.x - 1.05 * u * size,
						y: note.y - lineH / 2,
						width: 2.1 * u * size,
						height: lineH,
						fill: note.fill,
						'fill-opacity': 0.9
					});
				}
				if (note.accidental) {
					const ax = note.x - headRx - 0.68 * u;
					const ay = note.y;
					const a = u * (0.8 + 0.12 * size);
					const d =
						note.accidental === 'sharp'
							? `M ${num(ax - 0.22 * a)} ${num(ay - 0.72 * a)} L ${num(ax - 0.14 * a)} ${num(ay + 0.72 * a)} ` +
								`M ${num(ax + 0.14 * a)} ${num(ay - 0.72 * a)} L ${num(ax + 0.22 * a)} ${num(ay + 0.72 * a)} ` +
								`M ${num(ax - 0.42 * a)} ${num(ay - 0.26 * a)} L ${num(ax + 0.42 * a)} ${num(ay - 0.42 * a)} ` +
								`M ${num(ax - 0.42 * a)} ${num(ay + 0.42 * a)} L ${num(ax + 0.42 * a)} ${num(ay + 0.26 * a)}`
							: `M ${num(ax - 0.1 * a)} ${num(ay - 0.85 * a)} L ${num(ax - 0.1 * a)} ${num(ay + 0.55 * a)} ` +
								`C ${num(ax + 0.35 * a)} ${num(ay + 0.55 * a)} ${num(ax + 0.48 * a)} ${num(ay + 0.05 * a)} ` +
								`${num(ax + 0.28 * a)} ${num(ay - 0.18 * a)} ` +
								`C ${num(ax + 0.12 * a)} ${num(ay - 0.35 * a)} ${num(ax - 0.02 * a)} ${num(ay - 0.28 * a)} ` +
								`${num(ax - 0.1 * a)} ${num(ay - 0.12 * a)}`;
					out += el('path', {
						d,
						fill: 'none',
						stroke: note.fill,
						'stroke-width': Math.max(1, 0.14 * a),
						'stroke-linecap': 'round'
					});
				}
				const hollow = note.kind === 'half';
				out += el('ellipse', {
					cx: note.x,
					cy: note.y,
					rx: headRx,
					ry: headRy,
					transform: `rotate(-18 ${num(note.x)} ${num(note.y)})`,
					fill: hollow ? 'none' : note.fill,
					...(hollow ? { stroke: note.fill, 'stroke-width': Math.max(1, 0.17 * u * size) } : {})
				});
				if (note.kind === 'dotted') {
					// Titik di ruang di atas kepala bila notnya di atas garis.
					const dotY = note.step % 2 === 0 ? note.y - u / 2 : note.y;
					out += el('circle', {
						cx: note.x + headRx + 0.45 * u,
						cy: dotY,
						r: Math.max(1, 0.14 * u * size),
						fill: note.fill
					});
				}
			}
		}
		return out;
	}
};

export default sheetMusic;
