import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 8, step: 1, default: 4 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.65 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.3, step: 0.05, default: 1 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Kecerahan relatif kasar dari `#rrggbb`, untuk memilih tinta terkuat dari latar. */
const luminance = (hex: string) => {
	const n = parseInt(hex.slice(1), 16);
	return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

/**
 * Satu tingkat cabang batang garing: titik pangkal di batang (`startY`),
 * jangkauan mendatar ujungnya (`reach`), dan tinggi ujung (`endY`), semua
 * dalam satuan lokal motif (u 0..1 keluar dari sumbu, v -1..1 ke bawah).
 * Tiga tingkat berpasangan cermin kiri-kanan, makin ke atas makin pendek,
 * seperti cabang pohon hayat Dayak Ngaju — bukan sulur yang mengembara.
 */
const TIERS = [
	{ startY: 0.34, reach: 0.8, endY: -0.04, curl: 0.165 },
	{ startY: 0.02, reach: 0.9, endY: -0.34, curl: 0.185 },
	{ startY: -0.3, reach: 0.72, endY: -0.62, curl: 0.17 }
] as const;

/**
 * Motif Dayak: batang garing tegak di sumbu tengah dengan tiga pasang
 * cabang melengkung simetris berpasangan cermin, tiap cabang berakhir
 * gulungan ujung daun pakis muda yang melingkar ke dalam dan beranak daun
 * kecil di sepanjang tangkainya. Pucuk tombak daun di puncak, sepasang akar
 * melengkung di kaki, dan belah ketupat pengisi di celah antar-motif,
 * diulang seperti ukiran/tenun.
 */
const motifDayak: PatternModule = {
	id: 'motif-dayak',
	name: 'Motif Dayak',
	category: 'tiles-textiles',
	params: { density: DENSITY, curve: CURVE, size: SIZE },
	// Dua motif selebar thumbnail dengan gulungan tegas supaya pasangan
	// cabang dan ujung pakisnya tetap terbaca kecil.
	thumbParams: { density: 2, curve: 0.75, size: 1.05 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const curve = Number(params.curve);
		const size = Number(params.size);

		// Seed: fase ulangan, gaya pucuk (tombak tunggal / tiga daun),
		// jumlah anak daun pakis, fase tukar warna aksen antar-motif, dan
		// jangkauan cabang tiap tingkat. Semua undian di muka dan dipakai
		// sama untuk semua motif, jadi cermin kiri-kanan tak pernah pecah.
		const phaseX = (rng() - 0.5) * 0.3;
		const phaseY = (rng() - 0.5) * 0.3;
		const tripleBud = rng() < 0.5;
		const leaflets = rng() < 0.5 ? 3 : 4;
		const accentPhase = rng() < 0.5 ? 0 : 1;
		const reachJitter = TIERS.map(() => (rng() - 0.5) * 0.07);
		const rootReach = 0.52 + rng() * 0.12;

		// Peran warna: tinta batang/cabang adalah warna terjauh dari latar
		// supaya siluet pohonnya selalu terbaca; empat warna lain bergilir
		// jadi anak daun, pucuk/simpul, ujung akar, dan pengisi celah.
		const bgLum = luminance(background);
		const byDistance = [...colors].sort(
			(a, b) => Math.abs(luminance(b) - bgLum) - Math.abs(luminance(a) - bgLum)
		);
		const ink = byDistance[0];
		const leaf = byDistance[1];
		const bud = byDistance[2];
		const rootTip = byDistance[3];
		const filler = byDistance[4];

		// Sel motif lebih tinggi dari lebar (pohon tegak). Lebar sel dari
		// density, dibatasi luas kanvas supaya jumlah motif tetap wajar di
		// kanvas ekstrem, dan dibatasi tinggi kanvas supaya motif utuh
		// tetap terlihat di kanvas lebar-pendek.
		const cellW = Math.min(
			Math.max(width / density, Math.sqrt((width * height) / 120)),
			Math.max(width / density, height / 1.05)
		);
		const cellH = cellW * 1.18;
		const cols = Math.ceil(width / cellW) + 2;
		const rows = Math.ceil(height / cellH) + 2;
		const startX = (width - (cols - 1) * cellW) / 2 + phaseX * cellW;
		const startY = (height - (rows - 1) * cellH) / 2 + phaseY * cellH;

		// Setengah ukuran motif; size memperbesar motif di dalam selnya
		// sampai cabang tetangga saling menyentuh seperti ukiran rapat.
		const sx = (cellW / 2) * size;
		const sy = (cellH / 2) * size;
		const branchW = Math.max(1.1, sx * 0.072);
		const curlW = Math.max(0.9, sx * 0.052);
		const leafW = Math.max(0.8, sx * 0.04);

		// Curve mengendalikan lengkung cabang sekaligus gulungan pakis:
		// 0 cabang landai berujung kait pendek, 1 cabang menjulang dan
		// ujungnya melingkar satu setengah putaran ke dalam.
		const arch = lerp(0.02, 0.16, curve);
		const curlTurn = lerp(210, 540, curve);
		const curlScale = lerp(0.72, 1.12, curve);

		// Semua motif digabung per lapisan jadi segelintir elemen path,
		// jadi jumlah elemen tetap kecil pada parameter maksimum.
		let fillers = '';
		let trunks = '';
		let branches = '';
		let curls = '';
		let leavesA = '';
		let leavesB = '';
		let budsA = '';
		let budsB = '';
		let veins = '';
		let rootTips = '';

		for (let col = 0; col < cols; col++) {
			// Kolom berselang bergeser setengah sel tegak, seperti ulangan
			// tenun, tetapi sumbu tiap batang tetap tegak lurus.
			const colOffset = col % 2 === 0 ? 0 : cellH / 2;
			for (let row = 0; row < rows; row++) {
				const cx = startX + col * cellW;
				const cy = startY + row * cellH + colOffset;
				const swapped = (col + row + accentPhase) % 2 === 1;
				// Motif yang seluruhnya di luar kanvas tak ditulis; undian
				// seed sudah selesai di muka, jadi culling ini tak mengubah
				// tampilan motif yang terlihat.
				const motifVisible = cx + sx > 0 && cx - sx < width && cy + sy > 0 && cy - sy < height;
				// Pemetaan lokal: u keluar dari sumbu (0..1), v tegak (-1..1).
				const X = (side: number, u: number) => cx + side * u * sx;
				const Y = (v: number) => cy + v * sy;
				const P = (side: number, u: number, v: number) => `${num(X(side, u))} ${num(Y(v))}`;

				// Pengisi celah di kanan motif: belah ketupat kecil berapit
				// dua titik, digambar paling belakang.
				const fx = cx + cellW / 2;
				const fr = cellW * 0.045;
				if (fx + fr > 0 && fx - fr < width && cy + fr * 3 > 0 && cy - fr * 3 < height) {
					fillers +=
						`M${num(fx)} ${num(cy - fr * 1.5)}L${num(fx + fr)} ${num(cy)}` +
						`L${num(fx)} ${num(cy + fr * 1.5)}L${num(fx - fr)} ${num(cy)}Z`;
					for (const dy of [-1, 1]) {
						const dotY = cy + dy * fr * 2.6;
						const dr = fr * 0.42;
						fillers +=
							`M${num(fx - dr)} ${num(dotY)}A${num(dr)} ${num(dr)} 0 1 0 ` +
							`${num(fx + dr)} ${num(dotY)}A${num(dr)} ${num(dr)} 0 1 0 ` +
							`${num(fx - dr)} ${num(dotY)}Z`;
					}
				}
				if (!motifVisible) continue;

				// Batang garing: tegak, meruncing ke atas, melebar jadi
				// pangkal akar di kaki, dengan ujung akar tengah menunjuk
				// ke bawah. Bukan batang meliuk — sumbunya lurus.
				trunks +=
					`M${P(1, 0.035, -0.7)}L${P(1, 0.055, -0.3)}L${P(1, 0.07, 0.05)}` +
					`L${P(1, 0.09, 0.42)}L${P(1, 0.135, 0.84)}L${P(1, 0.05, 0.88)}` +
					`L${P(1, 0, 1)}L${P(-1, 0.05, 0.88)}L${P(-1, 0.135, 0.84)}` +
					`L${P(-1, 0.09, 0.42)}L${P(-1, 0.07, 0.05)}L${P(-1, 0.055, -0.3)}` +
					`L${P(-1, 0.035, -0.7)}Z`;

				// Pucuk daun tombak di puncak batang, dengan tulang daun
				// tinta di tengahnya; sebagian seed menambah dua daun
				// samping yang membuka simetris.
				const budPath =
					`M${P(1, 0, -1)}Q${P(1, 0.15, -0.78)} ${P(1, 0.1, -0.58)}` +
					`Q${P(1, 0.05, -0.5)} ${P(1, 0, -0.52)}Q${P(-1, 0.05, -0.5)} ` +
					`${P(-1, 0.1, -0.58)}Q${P(-1, 0.15, -0.78)} ${P(1, 0, -1)}Z`;
				if (swapped) budsB += budPath;
				else budsA += budPath;
				veins += `M${P(1, 0, -0.94)}L${P(1, 0, -0.58)}`;
				if (tripleBud) {
					for (const side of [-1, 1]) {
						const sideLeaf =
							`M${P(side, 0.04, -0.56)}Q${P(side, 0.34, -0.82)} ` +
							`${P(side, 0.42, -0.94)}Q${P(side, 0.2, -0.66)} ` +
							`${P(side, 0.05, -0.48)}Z`;
						if (swapped) budsB += sideLeaf;
						else budsA += sideLeaf;
					}
				}

				// Simpul cincin di batang pada tiap pangkal cabang, tempat
				// pasangan cabang keluar dari sumbu.
				for (const tier of TIERS) {
					const r = sx * 0.075;
					const node =
						`M${num(cx - r)} ${num(Y(tier.startY))}` +
						`A${num(r)} ${num(r)} 0 1 0 ${num(cx + r)} ${num(Y(tier.startY))}` +
						`A${num(r)} ${num(r)} 0 1 0 ${num(cx - r)} ${num(Y(tier.startY))}Z`;
					if (swapped) budsB += node;
					else budsA += node;
				}

				for (const side of [-1, 1]) {
					TIERS.forEach((tier, index) => {
						const reach = tier.reach + reachJitter[index];
						// Cabang melengkung keluar lalu menjulang: titik
						// kontrol kedua terangkat mengikuti curve.
						const p0 = [X(side, 0.02), Y(tier.startY)];
						const p1 = [X(side, reach * 0.38), Y(tier.startY - arch * 0.4)];
						const p2 = [X(side, reach * 0.78), Y(tier.endY + 0.16 - arch)];
						const p3 = [X(side, reach), Y(tier.endY)];
						branches +=
							`M${num(p0[0])} ${num(p0[1])}C${num(p1[0])} ${num(p1[1])} ` +
							`${num(p2[0])} ${num(p2[1])} ${num(p3[0])} ${num(p3[1])}`;

						// Ujung daun pakis: dari ujung cabang, tangkai
						// melingkar ke dalam (ke arah sumbu) mengecil
						// seperti pakis muda yang belum membuka. Pusat
						// gulungan di sebelah dalam ujung cabang.
						const r = tier.curl * curlScale;
						const centerU = reach - r;
						// Segmen relatif `l` menjaga path tetap ringkas;
						// langkah ~30° cukup halus dengan sambungan bulat.
						const steps = Math.max(8, Math.round(curlTurn / 30));
						let spiral = `M${num(p3[0])} ${num(p3[1])}`;
						let prevX = p3[0];
						let prevY = p3[1];
						for (let i = 1; i <= steps; i++) {
							const t = i / steps;
							const angle = (-curlTurn * t * Math.PI) / 180;
							const rad = r * lerp(1, 0.28, t);
							const x = X(side, centerU + Math.cos(angle) * rad);
							const y = Y(tier.endY + (Math.sin(angle) * rad * sx) / sy);
							spiral += `l${num(x - prevX)} ${num(y - prevY)}`;
							prevX = x;
							prevY = y;
						}
						curls += spiral;

						// Anak daun pakis di sepanjang tangkai cabang:
						// pasangan miring ke arah ujung di kedua sisi
						// tangkai, makin pendek mendekati gulungan.
						for (let i = 0; i < leaflets; i++) {
							const t = 0.22 + (0.68 * i) / Math.max(1, leaflets - 1);
							const mt = 1 - t;
							const bx =
								mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t ** 3 * p3[0];
							const by =
								mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t ** 3 * p3[1];
							let tx =
								3 * mt * mt * (p1[0] - p0[0]) +
								6 * mt * t * (p2[0] - p1[0]) +
								3 * t * t * (p3[0] - p2[0]);
							let ty =
								3 * mt * mt * (p1[1] - p0[1]) +
								6 * mt * t * (p2[1] - p1[1]) +
								3 * t * t * (p3[1] - p2[1]);
							const len = Math.hypot(tx, ty) || 1;
							tx /= len;
							ty /= len;
							const leafLen = sx * lerp(0.19, 0.09, t);
							for (const flip of [-1, 1]) {
								// Putar arah tangkai ±50°: anak daun miring
								// ke ujung, bukan tegak lurus seperti sisir.
								const a = (flip * 50 * Math.PI) / 180;
								const dx = tx * Math.cos(a) - ty * Math.sin(a);
								const dy = tx * Math.sin(a) + ty * Math.cos(a);
								const l = flip < 0 ? leafLen : leafLen * 0.58;
								const seg = `M${num(bx)} ${num(by)}l${num(dx * l)} ${num(dy * l)}`;
								if (swapped) leavesB += seg;
								else leavesA += seg;
							}
						}
					});

					// Akar melengkung keluar dari pangkal, ujungnya
					// mengait ke atas dengan titik aksen — pasangan cermin
					// cabang di atas, bukan sulur bebas.
					const rootEndU = rootReach;
					const rootEndV = 0.8;
					branches +=
						`M${P(side, 0.04, 0.72)}C${P(side, rootReach * 0.45, 0.94)} ` +
						`${P(side, rootReach * 0.85, 0.96)} ${P(side, rootEndU, rootEndV)}`;
					const rr = 0.085 * curlScale;
					const rootCenterU = rootEndU - rr;
					let rootCurl = `M${P(side, rootEndU, rootEndV)}`;
					const rootSteps = 12;
					let rootPrevX = X(side, rootEndU);
					let rootPrevY = Y(rootEndV);
					for (let i = 1; i <= rootSteps; i++) {
						const t = i / rootSteps;
						const angle = (-lerp(160, 380, curve) * t * Math.PI) / 180;
						const rad = rr * lerp(1, 0.35, t);
						const x = X(side, rootCenterU + Math.cos(angle) * rad);
						const y = Y(rootEndV + (Math.sin(angle) * rad * sx) / sy);
						rootCurl += `l${num(x - rootPrevX)} ${num(y - rootPrevY)}`;
						rootPrevX = x;
						rootPrevY = y;
					}
					curls += rootCurl;
					const tipR = Math.max(1, sx * 0.045);
					rootTips +=
						`M${num(X(side, rootCenterU) - tipR)} ${num(Y(rootEndV))}` +
						`A${num(tipR)} ${num(tipR)} 0 1 0 ${num(X(side, rootCenterU) + tipR)} ` +
						`${num(Y(rootEndV))}A${num(tipR)} ${num(tipR)} 0 1 0 ` +
						`${num(X(side, rootCenterU) - tipR)} ${num(Y(rootEndV))}Z`;
				}
			}
		}

		const strokeAttrs = {
			fill: 'none',
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round'
		} as const;
		let out = el('rect', { width, height, fill: background });
		out += el('path', { d: fillers, fill: filler, opacity: 0.85 });
		// Anak daun digambar sebelum cabang supaya pangkalnya tertutup
		// tangkai; motif tetangga bertukar warna daun dan pucuknya.
		out += el('path', {
			d: leavesA,
			stroke: leaf,
			'stroke-width': leafW,
			...strokeAttrs
		});
		out += el('path', {
			d: leavesB,
			stroke: bud,
			'stroke-width': leafW,
			...strokeAttrs
		});
		out += el('path', { d: trunks, fill: ink });
		out += el('path', {
			d: branches,
			stroke: ink,
			'stroke-width': branchW,
			...strokeAttrs
		});
		out += el('path', { d: curls, stroke: ink, 'stroke-width': curlW, ...strokeAttrs });
		out += el('path', { d: budsA, fill: bud });
		out += el('path', { d: budsB, fill: leaf });
		out += el('path', {
			d: veins,
			stroke: ink,
			'stroke-width': Math.max(0.8, sx * 0.03),
			...strokeAttrs
		});
		out += el('path', { d: rootTips, fill: rootTip });
		return out;
	}
};

export default motifDayak;
