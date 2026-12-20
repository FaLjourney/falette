import type { Category, ParamSchema, Params } from '../engine/types';

/**
 * Metadata ringan pola: cukup untuk pemilih, galeri, dan slider parameter
 * tanpa memuat modul pola. Modulnya sendiri dimuat per kebutuhan lewat
 * loadPattern() di patterns/index.ts. Isi berkas ini harus sama persis
 * dengan metadata modul pola; kesesuaiannya dikunci tes di meta.test.ts.
 */
export interface PatternMeta {
	id: string;
	name: string;
	category: Category;
	params: ParamSchema;
	thumbParams?: Params;
}

/** 200 pola untuk UI, urutan sama seperti yang ditampilkan Create. ID permanen (PAT-09). */
export const PATTERN_META: readonly PatternMeta[] = [
	{
		id: 'arcs',
		name: 'Arcs',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 5
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			focus: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'hills',
		name: 'Hills',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 5
			},
			height: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		}
	},
	{
		id: 'waves',
		name: 'Waves',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 6
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			},
			frequency: {
				type: 'number',
				min: 1,
				max: 6,
				step: 1,
				default: 2
			}
		}
	},
	{
		id: 'gradient',
		name: 'Gradient',
		category: 'gradient',
		params: {
			type: {
				type: 'choice',
				options: ['linear', 'radial'],
				default: 'linear'
			},
			angle: {
				type: 'number',
				min: 0,
				max: 360,
				step: 1,
				default: 135
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'mesh-gradient',
		name: 'Mesh gradient',
		category: 'gradient',
		params: {
			count: {
				type: 'number',
				min: 3,
				max: 8,
				step: 1,
				default: 5
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			}
		}
	},
	{
		id: 'blobs',
		name: 'Blobs',
		category: 'organic',
		params: {
			count: {
				type: 'number',
				min: 1,
				max: 12,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			irregularity: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			complexity: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			}
		}
	},
	{
		id: 'dots',
		name: 'Dots',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 16,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.45
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		}
	},
	{
		id: 'stripes',
		name: 'Stripes',
		category: 'geometry',
		params: {
			angle: {
				type: 'number',
				min: 0,
				max: 180,
				step: 15,
				default: 135
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.2
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'circles',
		name: 'Circles',
		category: 'geometry',
		params: {
			type: {
				type: 'choice',
				options: ['scatter', 'rings'],
				default: 'scatter'
			},
			count: {
				type: 'number',
				min: 4,
				max: 20,
				step: 1,
				default: 6
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.2
			}
		}
	},
	{
		id: 'low-poly',
		name: 'Low-poly',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 20,
				step: 1,
				default: 8
			},
			irregularity: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'truchet',
		name: 'Truchet',
		category: 'tiles-textiles',
		params: {
			style: {
				type: 'choice',
				options: ['arcs', 'diagonals'],
				default: 'arcs'
			},
			count: {
				type: 'number',
				min: 4,
				max: 30,
				step: 1,
				default: 10
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 1
			}
		}
	},
	{
		id: 'radial-burst',
		name: 'Radial burst',
		category: 'lines-flow',
		params: {
			type: {
				type: 'choice',
				options: ['burst', 'spiral'],
				default: 'burst'
			},
			count: {
				type: 'number',
				min: 6,
				max: 36,
				step: 1,
				default: 16
			},
			twist: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0
			}
		}
	},
	{
		id: 'ridge-lines',
		name: 'Ridge Lines',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 4,
				max: 24,
				step: 1,
				default: 12
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			frequency: {
				type: 'number',
				min: 1,
				max: 6,
				step: 0.5,
				default: 2.5
			}
		}
	},
	{
		id: 'topography',
		name: 'Topography',
		category: 'landscape',
		params: {
			levels: {
				type: 'number',
				min: 6,
				max: 30,
				step: 1,
				default: 14
			},
			scale: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			}
		}
	},
	{
		id: 'duotone-shapes',
		name: 'Duotone Shapes',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 8,
				step: 1,
				default: 4
			},
			size: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.75
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		}
	},
	{
		id: 'voronoi',
		name: 'Voronoi',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 16,
				step: 1,
				default: 6
			},
			irregularity: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.8
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'hexagon',
		name: 'Hexagon',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.9
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		}
	},
	{
		id: 'bauhaus',
		name: 'Bauhaus',
		category: 'geometry',
		params: {
			count: {
				type: 'number',
				min: 2,
				max: 12,
				step: 1,
				default: 5
			},
			fill: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.8
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			}
		}
	},
	{
		id: 'phyllotaxis',
		name: 'Phyllotaxis',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			divergence: {
				type: 'number',
				min: -1,
				max: 1,
				step: 0.05,
				default: 0
			},
			style: {
				type: 'choice',
				options: ['arms', 'rings'],
				default: 'arms'
			}
		}
	},
	{
		id: 'papercut',
		name: 'Papercut',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 5
			},
			height: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			shadow: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'wavy-stripes',
		name: 'Wavy Stripes',
		category: 'lines-flow',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 16,
				step: 1,
				default: 8
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			frequency: {
				type: 'number',
				min: 1,
				max: 6,
				step: 0.5,
				default: 2
			}
		}
	},
	{
		id: 'mondrian',
		name: 'Mondrian',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 7,
				step: 1,
				default: 4
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 0.5,
				step: 0.05,
				default: 0.1
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		}
	},
	{
		id: 'conic-gradient',
		name: 'Conic Gradient',
		category: 'gradient',
		params: {
			angle: {
				type: 'number',
				min: 0,
				max: 360,
				step: 1,
				default: 45
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			focus: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'pine-forest',
		name: 'Pine forest',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 8,
				step: 1,
				default: 4
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			fog: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'halftone',
		name: 'Halftone',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 8,
				max: 32,
				step: 1,
				default: 18
			},
			size: {
				type: 'number',
				min: 0.15,
				max: 1,
				step: 0.05,
				default: 0.8
			},
			angle: {
				type: 'number',
				min: 0,
				max: 45,
				step: 5,
				default: 15
			}
		},
		thumbParams: {
			density: 12,
			size: 0.9
		}
	},
	{
		id: 'flow-field',
		name: 'Flow Field',
		category: 'lines-flow',
		params: {
			density: {
				type: 'number',
				min: 8,
				max: 28,
				step: 1,
				default: 16
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 3,
				step: 0.25,
				default: 1.25
			}
		},
		thumbParams: {
			density: 10,
			thickness: 2
		}
	},
	{
		id: 'clouds',
		name: 'Clouds',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.5,
				max: 1.5,
				step: 0.05,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 4,
			size: 1.2
		}
	},
	{
		id: 'fractal',
		name: 'Fractal',
		category: 'math',
		params: {
			type: {
				type: 'choice',
				options: ['triangle', 'carpet'],
				default: 'triangle'
			},
			count: {
				type: 'number',
				min: 1,
				max: 6,
				step: 1,
				default: 2
			},
			depth: {
				type: 'number',
				min: 1,
				max: 6,
				step: 1,
				default: 4
			}
		}
	},
	{
		id: 'chevron',
		name: 'Chevron',
		category: 'tiles-textiles',
		params: {
			count: {
				type: 'number',
				min: 2,
				max: 16,
				step: 1,
				default: 4
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.75
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		}
	},
	{
		id: 'isometric-cubes',
		name: 'Isometric cubes',
		category: 'geometry',
		params: {
			count: {
				type: 'number',
				min: 3,
				max: 20,
				step: 1,
				default: 6
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0
			},
			density: {
				type: 'number',
				min: 0.4,
				max: 1,
				step: 0.05,
				default: 1
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.25
			}
		}
	},
	{
		id: 'argyle',
		name: 'Argyle',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 6
			},
			stretch: {
				type: 'number',
				min: 0.8,
				max: 2.2,
				step: 0.1,
				default: 1.4
			},
			thickness: {
				type: 'number',
				min: 0.01,
				max: 0.1,
				step: 0.01,
				default: 0.04
			}
		},
		thumbParams: {
			density: 4,
			thickness: 0.05
		}
	},
	{
		id: 'plaid',
		name: 'Plaid',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			thickness: {
				type: 'number',
				min: 0.15,
				max: 1,
				step: 0.05,
				default: 0.7
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 4,
			thickness: 0.85
		}
	},
	{
		id: 'scales',
		name: 'Scales',
		category: 'tiles-textiles',
		params: {
			count: {
				type: 'number',
				min: 4,
				max: 30,
				step: 1,
				default: 8
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.25
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			}
		}
	},
	{
		id: 'memphis',
		name: 'Memphis',
		category: 'geometry',
		params: {
			count: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'terrazzo',
		name: 'Terrazzo',
		category: 'tiles-textiles',
		params: {
			shape: {
				type: 'choice',
				options: ['shards', 'pebbles'],
				default: 'shards'
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			}
		}
	},
	{
		id: 'moire',
		name: 'Moiré',
		category: 'lines-flow',
		params: {
			density: {
				type: 'number',
				min: 6,
				max: 36,
				step: 1,
				default: 18
			},
			spread: {
				type: 'number',
				min: 0.05,
				max: 1,
				step: 0.05,
				default: 0.4
			},
			thickness: {
				type: 'number',
				min: 0.05,
				max: 0.6,
				step: 0.05,
				default: 0.2
			}
		},
		thumbParams: {
			density: 11,
			spread: 0.45,
			thickness: 0.2
		}
	},
	{
		id: 'spirograph',
		name: 'Spirograph',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			spread: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.65
			},
			layers: {
				type: 'number',
				min: 1,
				max: 9,
				step: 1,
				default: 5
			}
		},
		thumbParams: {
			density: 6,
			spread: 0.75,
			layers: 4
		}
	},
	{
		id: 'rose-curves',
		name: 'Rose curves',
		category: 'math',
		params: {
			count: {
				type: 'number',
				min: 2,
				max: 12,
				step: 1,
				default: 5
			},
			petals: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 6
			},
			depth: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			},
			shape: {
				type: 'choice',
				options: ['rose', 'star', 'mixed'],
				default: 'rose'
			}
		}
	},
	{
		id: 'circle-packing',
		name: 'Circle packing',
		category: 'geometry',
		params: {
			style: {
				type: 'choice',
				options: ['rings', 'solid', 'soft'],
				default: 'rings'
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			}
		}
	},
	{
		id: 'ripple',
		name: 'Ripple',
		category: 'lines-flow',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 7
			},
			thickness: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.35
			},
			spread: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 6,
			thickness: 0.5,
			spread: 1.15
		}
	},
	{
		id: 'plexus',
		name: 'Plexus',
		category: 'lines-flow',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			spread: {
				type: 'number',
				min: 0.8,
				max: 2.4,
				step: 0.05,
				default: 1.45
			},
			size: {
				type: 'number',
				min: 0.015,
				max: 0.1,
				step: 0.005,
				default: 0.04
			}
		},
		thumbParams: {
			density: 4,
			spread: 1.6,
			size: 0.07
		}
	},
	{
		id: 'maze',
		name: 'Maze',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 18,
				step: 1,
				default: 9
			},
			thickness: {
				type: 'number',
				min: 0.05,
				max: 0.5,
				step: 0.05,
				default: 0.2
			},
			spread: {
				type: 'number',
				min: 0,
				max: 0.6,
				step: 0.05,
				default: 0.1
			}
		},
		thumbParams: {
			density: 6,
			thickness: 0.24
		}
	},
	{
		id: 'cellular-automata',
		name: 'Cellular automata',
		category: 'math',
		params: {
			type: {
				type: 'choice',
				options: ['rule', 'life'],
				default: 'rule'
			},
			count: {
				type: 'number',
				min: 16,
				max: 120,
				step: 1,
				default: 40
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.2
			}
		}
	},
	{
		id: 'starfield',
		name: 'Starfield',
		category: 'sky-weather',
		params: {
			type: {
				type: 'choice',
				options: ['stars', 'bokeh'],
				default: 'stars'
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'penrose',
		name: 'Penrose tiling',
		category: 'tiles-textiles',
		params: {
			count: {
				type: 'number',
				min: 3,
				max: 30,
				step: 1,
				default: 8
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.25
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.2
			},
			style: {
				type: 'choice',
				options: ['flow', 'facets'],
				default: 'flow'
			}
		}
	},
	{
		id: 'kaleidoscope',
		name: 'Kaleidoscope',
		category: 'math',
		params: {
			count: {
				type: 'number',
				min: 3,
				max: 16,
				step: 1,
				default: 8
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			shape: {
				type: 'choice',
				options: ['shards', 'petals', 'dots'],
				default: 'shards'
			}
		}
	},
	{
		id: 'op-art',
		name: 'Op Art',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 16,
				step: 1,
				default: 9
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			focus: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			density: 6,
			curve: 0.7
		}
	},
	{
		id: 'houndstooth',
		name: 'Houndstooth',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 6
			},
			angle: {
				type: 'number',
				min: 0,
				max: 45,
				step: 5,
				default: 0
			},
			stretch: {
				type: 'number',
				min: 0.7,
				max: 1.4,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 3
		}
	},
	{
		id: 'herringbone',
		name: 'Herringbone',
		category: 'tiles-textiles',
		params: {
			type: {
				type: 'choice',
				options: ['herringbone', 'basket'],
				default: 'herringbone'
			},
			count: {
				type: 'number',
				min: 3,
				max: 16,
				step: 1,
				default: 6
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		}
	},
	{
		id: 'overlapping-circles',
		name: 'Overlapping Circles',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.55,
				max: 1,
				step: 0.05,
				default: 0.85
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			density: 3
		}
	},
	{
		id: 'metaballs',
		name: 'Metaballs',
		category: 'organic',
		params: {
			count: {
				type: 'number',
				min: 4,
				max: 30,
				step: 1,
				default: 12
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			layers: {
				type: 'number',
				min: 2,
				max: 5,
				step: 1,
				default: 4
			}
		}
	},
	{
		id: 'l-system',
		name: 'L-system',
		category: 'organic',
		params: {
			type: {
				type: 'choice',
				options: ['mixed', 'tree', 'fern', 'weed'],
				default: 'mixed'
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			depth: {
				type: 'number',
				min: 1,
				max: 5,
				step: 1,
				default: 4
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'stippling',
		name: 'Stippling',
		category: 'retro-digital',
		params: {
			type: {
				type: 'choice',
				options: ['orbs', 'clouds'],
				default: 'orbs'
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'crosshatch',
		name: 'Crosshatch',
		category: 'lines-flow',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 5,
				step: 1,
				default: 4
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			scale: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			irregularity: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'mosaic',
		name: 'Mosaic',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 20,
				step: 1,
				default: 9
			},
			size: {
				type: 'number',
				min: 0.7,
				max: 1,
				step: 0.05,
				default: 0.9
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			density: 6
		}
	},
	{
		id: 'circuit',
		name: 'Circuit traces',
		category: 'retro-digital',
		params: {
			count: {
				type: 'number',
				min: 8,
				max: 40,
				step: 1,
				default: 18
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		}
	},
	{
		id: 'ribbons',
		name: 'Ribbons',
		category: 'lines-flow',
		params: {
			count: {
				type: 'number',
				min: 2,
				max: 12,
				step: 1,
				default: 5
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			twist: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		}
	},
	{
		id: 'synthwave',
		name: 'Synthwave',
		category: 'retro-digital',
		params: {
			size: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			count: {
				type: 'number',
				min: 0,
				max: 12,
				step: 1,
				default: 7
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			type: {
				type: 'choice',
				options: ['mountains', 'plain'],
				default: 'mountains'
			}
		}
	},
	{
		id: 'wireframe-terrain',
		name: 'Wireframe Terrain',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 8,
				max: 28,
				step: 1,
				default: 16
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			},
			frequency: {
				type: 'number',
				min: 1,
				max: 6,
				step: 0.5,
				default: 2.5
			}
		},
		thumbParams: {
			density: 10,
			amplitude: 0.6
		}
	},
	{
		id: 'origami',
		name: 'Origami',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			angle: {
				type: 'number',
				min: 0,
				max: 180,
				step: 5,
				default: 45
			},
			amplitude: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 4
		}
	},
	{
		id: 'crackle',
		name: 'Crackle',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 11,
				step: 1,
				default: 6
			},
			thickness: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.4
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		},
		thumbParams: {
			density: 4,
			thickness: 0.7
		}
	},
	{
		id: 'agate',
		name: 'Agate',
		category: 'organic',
		params: {
			bands: {
				type: 'number',
				min: 8,
				max: 48,
				step: 1,
				default: 22
			},
			irregularity: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			type: {
				type: 'choice',
				options: ['agate', 'geode'],
				default: 'agate'
			}
		}
	},
	{
		id: 'string-art',
		name: 'String art',
		category: 'lines-flow',
		params: {
			type: {
				type: 'choice',
				options: ['star', 'grid', 'circle'],
				default: 'star'
			},
			count: {
				type: 'number',
				min: 8,
				max: 48,
				step: 1,
				default: 24
			},
			thickness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		}
	},
	{
		id: 'waveform',
		name: 'Waveform',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 12,
				max: 80,
				step: 1,
				default: 36
			},
			amplitude: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.75
			},
			thickness: {
				type: 'number',
				min: 0.2,
				max: 0.9,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 18,
			amplitude: 0.85,
			thickness: 0.6
		}
	},
	{
		id: 'holographic',
		name: 'Holographic',
		category: 'gradient',
		params: {
			angle: {
				type: 'number',
				min: 0,
				max: 360,
				step: 1,
				default: 135
			},
			count: {
				type: 'number',
				min: 1,
				max: 6,
				step: 1,
				default: 3
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'golden-spiral',
		name: 'Golden Spiral',
		category: 'math',
		params: {
			layers: {
				type: 'number',
				min: 5,
				max: 11,
				step: 1,
				default: 8
			},
			thickness: {
				type: 'number',
				min: 0.25,
				max: 2,
				step: 0.05,
				default: 1
			},
			angle: {
				type: 'number',
				min: -24,
				max: 24,
				step: 1,
				default: 0
			}
		},
		thumbParams: {
			layers: 6,
			thickness: 1.4
		}
	},
	{
		id: 'hyperbolic',
		name: 'Hyperbolic',
		category: 'math',
		params: {
			layers: {
				type: 'number',
				min: 5,
				max: 9,
				step: 1,
				default: 7
			},
			density: {
				type: 'number',
				min: 5,
				max: 10,
				step: 1,
				default: 6
			},
			curve: {
				type: 'number',
				min: 0.4,
				max: 2,
				step: 0.1,
				default: 1.2
			}
		},
		thumbParams: {
			layers: 6,
			density: 5,
			curve: 1.1
		}
	},
	{
		id: 'chladni',
		name: 'Chladni',
		category: 'math',
		params: {
			frequency: {
				type: 'number',
				min: 2,
				max: 7,
				step: 1,
				default: 3
			},
			layers: {
				type: 'number',
				min: 1,
				max: 5,
				step: 1,
				default: 3
			},
			thickness: {
				type: 'number',
				min: 0.2,
				max: 2,
				step: 0.1,
				default: 0.7
			}
		},
		thumbParams: {
			frequency: 2,
			layers: 2,
			thickness: 1.4
		}
	},
	{
		id: 'tunnel',
		name: 'Tunnel',
		category: 'lines-flow',
		params: {
			shape: {
				type: 'choice',
				options: ['circle', 'square', 'hexagon', 'triangle'],
				default: 'circle'
			},
			count: {
				type: 'number',
				min: 6,
				max: 40,
				step: 1,
				default: 16
			},
			twist: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			},
			gap: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			}
		}
	},
	{
		id: 'camouflage',
		name: 'Camouflage',
		category: 'organic',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 6,
				step: 1,
				default: 5
			},
			scale: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			irregularity: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			style: {
				type: 'choice',
				options: ['woodland', 'digital'],
				default: 'woodland'
			}
		}
	},
	{
		id: 'wood-grain',
		name: 'Wood Grain',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 24,
				step: 1,
				default: 12
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			stretch: {
				type: 'number',
				min: 0.6,
				max: 1.8,
				step: 0.05,
				default: 1.15
			}
		},
		thumbParams: {
			density: 7,
			amplitude: 0.65
		}
	},
	{
		id: 'brick',
		name: 'Brick',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 14,
				step: 1,
				default: 8
			},
			stretch: {
				type: 'number',
				min: 1.2,
				max: 3.2,
				step: 0.1,
				default: 2.1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5
		}
	},
	{
		id: 'knit',
		name: 'Knit',
		category: 'tiles-textiles',
		params: {
			style: {
				type: 'choice',
				options: ['fairisle', 'stripes'],
				default: 'fairisle'
			},
			count: {
				type: 'number',
				min: 6,
				max: 32,
				step: 1,
				default: 16
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		}
	},
	{
		id: 'twill',
		name: 'Twill',
		category: 'tiles-textiles',
		params: {
			count: {
				type: 'number',
				min: 10,
				max: 60,
				step: 1,
				default: 26
			},
			sheen: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		}
	},
	{
		id: 'lightning',
		name: 'Lightning',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 1,
				max: 5,
				step: 1,
				default: 2
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			thickness: {
				type: 'number',
				min: 0.3,
				max: 2.5,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			density: 2,
			spread: 0.65,
			thickness: 1.6
		}
	},
	{
		id: 'rain-snow',
		name: 'Rain Snow',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 18,
				step: 1,
				default: 9
			},
			angle: {
				type: 'number',
				min: -1,
				max: 1,
				step: 0.05,
				default: 0.35
			},
			size: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		},
		thumbParams: {
			density: 7,
			angle: 0.5,
			size: 0.7
		}
	},
	{
		id: 'skyline',
		name: 'Skyline',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 5,
				step: 1,
				default: 3
			},
			density: {
				type: 'number',
				min: 4,
				max: 14,
				step: 1,
				default: 8
			},
			height: {
				type: 'number',
				min: 0.25,
				max: 0.85,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 6,
			height: 0.65
		}
	},
	{
		id: 'fantasy-map',
		name: 'Fantasy map',
		category: 'landscape',
		params: {
			land: {
				type: 'number',
				min: 0.15,
				max: 0.6,
				step: 0.05,
				default: 0.35
			},
			scale: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			},
			ripples: {
				type: 'number',
				min: 0,
				max: 6,
				step: 1,
				default: 3
			}
		}
	},
	{
		id: 'street-map',
		name: 'Street map',
		category: 'landscape',
		params: {
			count: {
				type: 'number',
				min: 3,
				max: 16,
				step: 1,
				default: 7
			},
			variation: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			angle: {
				type: 'number',
				min: 0,
				max: 90,
				step: 5,
				default: 20
			},
			water: {
				type: 'choice',
				options: ['river', 'none'],
				default: 'river'
			}
		}
	},
	{
		id: 'graph-paper',
		name: 'Graph Paper',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 10,
				max: 36,
				step: 1,
				default: 18
			},
			layers: {
				type: 'number',
				min: 1,
				max: 3,
				step: 1,
				default: 2
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 2.5,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			density: 10,
			layers: 2,
			thickness: 1.8
		}
	},
	{
		id: 'hud-radar',
		name: 'HUD Radar',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 7,
				step: 1,
				default: 4
			},
			spread: {
				type: 'number',
				min: 15,
				max: 150,
				step: 5,
				default: 65
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 3,
				step: 0.25,
				default: 1
			}
		},
		thumbParams: {
			density: 3,
			spread: 80,
			thickness: 2
		}
	},
	{
		id: 'marbling',
		name: 'Marbling',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 6,
				max: 36,
				step: 1,
				default: 18
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 10,
			curve: 0.7,
			amplitude: 0.5
		}
	},
	{
		id: 'reaction-diffusion',
		name: 'Reaction Diffusion',
		category: 'organic',
		params: {
			size: {
				type: 'number',
				min: 0.7,
				max: 1.7,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			},
			density: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		}
	},
	{
		id: 'dithering',
		name: 'Dithering',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 24,
				max: 80,
				step: 2,
				default: 48
			},
			angle: {
				type: 'number',
				min: 0,
				max: 360,
				step: 5,
				default: 125
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.7
			}
		},
		thumbParams: {
			density: 32
		}
	},
	{
		id: 'glitch',
		name: 'Glitch',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 12,
				max: 56,
				step: 2,
				default: 28
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		},
		thumbParams: {
			density: 18,
			amplitude: 0.65,
			spread: 0.55
		}
	},
	{
		id: 'mandelbrot',
		name: 'Mandelbrot',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 48,
				max: 120,
				step: 8,
				default: 80
			},
			layers: {
				type: 'number',
				min: 16,
				max: 80,
				step: 4,
				default: 44
			},
			focus: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			density: 56,
			layers: 36,
			focus: 0.15
		}
	},
	{
		id: 'domain-warp',
		name: 'Domain Warp',
		category: 'organic',
		params: {
			frequency: {
				type: 'number',
				min: 1,
				max: 4,
				step: 0.25,
				default: 2
			},
			amplitude: {
				type: 'number',
				min: 0,
				max: 3,
				step: 0.1,
				default: 1.4
			},
			layers: {
				type: 'number',
				min: 3,
				max: 18,
				step: 1,
				default: 10
			}
		},
		thumbParams: {
			frequency: 1.5,
			layers: 7
		}
	},
	{
		id: 'dla',
		name: 'DLA',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 0.15,
				max: 0.85,
				step: 0.05,
				default: 0.45
			},
			thickness: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			density: 0.4,
			thickness: 1.4,
			spread: 0.15
		}
	},
	{
		id: 'digital-rain',
		name: 'Digital Rain',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 14,
				max: 44,
				step: 2,
				default: 28
			},
			size: {
				type: 'number',
				min: 0.8,
				max: 1.6,
				step: 0.05,
				default: 1.2
			},
			stretch: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 16,
			size: 1.35,
			stretch: 0.7
		}
	},
	{
		id: 'strange-attractor',
		name: 'Strange Attractor',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 60,
				max: 160,
				step: 10,
				default: 140
			},
			size: {
				type: 'number',
				min: 0.7,
				max: 1.3,
				step: 0.05,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.1,
				default: 0.4
			}
		},
		thumbParams: {
			density: 70,
			softness: 0.6
		}
	},
	{
		id: 'plasma',
		name: 'Plasma',
		category: 'gradient',
		params: {
			frequency: {
				type: 'number',
				min: 1,
				max: 6,
				step: 0.25,
				default: 2.25
			},
			curve: {
				type: 'number',
				min: 0,
				max: 2,
				step: 0.1,
				default: 0.8
			},
			softness: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.65
			}
		},
		thumbParams: {
			frequency: 1.5,
			curve: 0.6
		}
	},
	{
		id: 'tie-dye',
		name: 'Tie-Dye',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 5,
				max: 20,
				step: 5,
				default: 10
			},
			curve: {
				type: 'number',
				min: 0,
				max: 2,
				step: 0.1,
				default: 1.1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5,
			curve: 1.3,
			softness: 0.35
		}
	},
	{
		id: 'watercolor',
		name: 'Watercolor',
		category: 'organic',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			layers: 5,
			size: 0.8,
			spread: 0.6
		}
	},
	{
		id: 'pixel-sort',
		name: 'Pixel Sort',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 56,
				max: 140,
				step: 4,
				default: 96
			},
			stretch: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			angle: {
				type: 'number',
				min: -36,
				max: 36,
				step: 4,
				default: 12
			}
		},
		thumbParams: {
			density: 56,
			stretch: 0.75
		}
	},
	{
		id: 'ascii',
		name: 'ASCII',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 28,
				max: 80,
				step: 1,
				default: 48
			},
			frequency: {
				type: 'number',
				min: 0.8,
				max: 4,
				step: 0.2,
				default: 2
			},
			curve: {
				type: 'number',
				min: 0.4,
				max: 2.4,
				step: 0.1,
				default: 1.1
			}
		},
		thumbParams: {
			density: 30,
			frequency: 1.6
		}
	},
	{
		id: 'fractal-flame',
		name: 'Fractal Flame',
		category: 'math',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 4,
				step: 1,
				default: 3
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			softness: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		},
		thumbParams: {
			softness: 0.75
		}
	},
	{
		id: 'newton-fractal',
		name: 'Newton Fractal',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 56,
				max: 130,
				step: 2,
				default: 108
			},
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.65,
				max: 1.6,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 64,
			layers: 5,
			size: 0.9
		}
	},
	{
		id: 'batik-kawung',
		name: 'Batik Kawung',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.3,
				step: 0.05,
				default: 1
			},
			thickness: {
				type: 'number',
				min: 0.01,
				max: 0.09,
				step: 0.005,
				default: 0.04
			}
		},
		thumbParams: {
			density: 4,
			size: 1.05,
			thickness: 0.055
		}
	},
	{
		id: 'moon-phases',
		name: 'Moon Phases',
		category: 'sky-weather',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.55,
				max: 1.2,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.25,
				max: 1,
				step: 0.05,
				default: 0.65
			}
		},
		thumbParams: {
			layers: 5,
			size: 1.1,
			spread: 0.85
		}
	},
	{
		id: 'rice-terraces',
		name: 'Rice Terraces',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 4,
				max: 14,
				step: 1,
				default: 8
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.25
			}
		},
		thumbParams: {
			layers: 6
		}
	},
	{
		id: 'bamboo-grove',
		name: 'Bamboo Grove',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 6,
				max: 24,
				step: 1,
				default: 13
			},
			height: {
				type: 'number',
				min: 0.45,
				max: 1,
				step: 0.05,
				default: 0.8
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			density: 9,
			height: 0.92,
			softness: 0.45
		}
	},
	{
		id: 'volcano',
		name: 'Volcano',
		category: 'landscape',
		params: {
			height: {
				type: 'number',
				min: 0.3,
				max: 0.75,
				step: 0.05,
				default: 0.5
			},
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 6
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			height: 0.62,
			layers: 5,
			softness: 0.65
		}
	},
	{
		id: 'monstera-leaves',
		name: 'Monstera Leaves',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.05,
				default: 1
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5,
			size: 1.1
		}
	},
	{
		id: 'coral-reef',
		name: 'Coral Reef',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 7
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 1.8,
				step: 0.1,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 6,
			thickness: 1.15,
			spread: 0.6
		}
	},
	{
		id: 'waterfall',
		name: 'Waterfall',
		category: 'landscape',
		params: {
			thickness: {
				type: 'number',
				min: 0.35,
				max: 1.8,
				step: 0.05,
				default: 0.9
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			spread: {
				type: 'number',
				min: 0.55,
				max: 1.6,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			thickness: 1.25,
			softness: 0.65,
			spread: 1.25
		}
	},
	{
		id: 'desert-dunes',
		name: 'Desert Dunes',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 6,
				step: 1,
				default: 4
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			angle: {
				type: 'number',
				min: -35,
				max: 35,
				step: 5,
				default: 20
			}
		},
		thumbParams: {
			layers: 3,
			curve: 0.7,
			angle: 25
		}
	},
	{
		id: 'rose-window',
		name: 'Rose Window',
		category: 'geometry',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 5,
				step: 1,
				default: 3
			},
			density: {
				type: 'number',
				min: 6,
				max: 24,
				step: 2,
				default: 12
			},
			thickness: {
				type: 'number',
				min: 0.1,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			layers: 3,
			density: 8,
			thickness: 0.65
		}
	},
	{
		id: 'zellige',
		name: 'Zellige',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 8,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.7,
				max: 1,
				step: 0.05,
				default: 0.9
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			density: 3,
			drift: 0.5
		}
	},
	{
		id: 'spiral-staircase',
		name: 'Spiral Staircase',
		category: 'geometry',
		params: {
			layers: {
				type: 'number',
				min: 1,
				max: 4,
				step: 1,
				default: 2
			},
			size: {
				type: 'number',
				min: 0.45,
				max: 0.9,
				step: 0.05,
				default: 0.7
			},
			angle: {
				type: 'number',
				min: 15,
				max: 36,
				step: 3,
				default: 24
			}
		},
		thumbParams: {
			layers: 3,
			size: 0.88,
			angle: 30
		}
	},
	{
		id: 'torii-gates',
		name: 'Torii Gates',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 6
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			layers: 5,
			spread: 0.35,
			softness: 0.35
		}
	},
	{
		id: 'bridge-truss',
		name: 'Bridge Truss',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 16,
				step: 1,
				default: 9
			},
			height: {
				type: 'number',
				min: 0.18,
				max: 0.52,
				step: 0.02,
				default: 0.34
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 2,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			density: 6,
			height: 0.42,
			thickness: 1.4
		}
	},
	{
		id: 'pagoda',
		name: 'Pagoda',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			height: {
				type: 'number',
				min: 0.35,
				max: 0.85,
				step: 0.05,
				default: 0.6
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			layers: 5,
			height: 0.74,
			softness: 0.4
		}
	},
	{
		id: 'mega-mendung',
		name: 'Mega Mendung',
		category: 'tiles-textiles',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 7,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			size: 1.25,
			spread: 0.3
		}
	},
	{
		id: 'batik-parang',
		name: 'Batik Parang',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			angle: {
				type: 'number',
				min: 15,
				max: 75,
				step: 5,
				default: 45
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.4,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 7,
			size: 0.95
		}
	},
	{
		id: 'tenun-ikat',
		name: 'Tenun Ikat',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			},
			spread: {
				type: 'number',
				min: 0.55,
				max: 1.25,
				step: 0.05,
				default: 0.9
			}
		},
		thumbParams: {
			density: 4,
			softness: 0.55,
			spread: 1.05
		}
	},
	{
		id: 'songket',
		name: 'Songket',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.35,
				max: 0.85,
				step: 0.05,
				default: 0.6
			},
			thickness: {
				type: 'number',
				min: 0.012,
				max: 0.06,
				step: 0.004,
				default: 0.028
			}
		},
		thumbParams: {
			density: 4,
			size: 0.68,
			thickness: 0.04
		}
	},
	{
		id: 'ulos',
		name: 'Ulos',
		category: 'tiles-textiles',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 6,
				step: 1,
				default: 3
			},
			density: {
				type: 'number',
				min: 6,
				max: 28,
				step: 1,
				default: 14
			},
			thickness: {
				type: 'number',
				min: 0.45,
				max: 0.85,
				step: 0.05,
				default: 0.65
			}
		},
		thumbParams: {
			layers: 3,
			density: 8,
			thickness: 0.6
		}
	},
	{
		id: 'kente',
		name: 'Kente',
		category: 'tiles-textiles',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 7,
				step: 1,
				default: 4
			},
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 6
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			layers: 3,
			density: 4
		}
	},
	{
		id: 'sashiko',
		name: 'Sashiko',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			thickness: {
				type: 'number',
				min: 0.03,
				max: 0.14,
				step: 0.01,
				default: 0.07
			},
			curve: {
				type: 'number',
				min: 0.55,
				max: 1.25,
				step: 0.05,
				default: 0.9
			}
		},
		thumbParams: {
			density: 4,
			thickness: 0.09
		}
	},
	{
		id: 'kilim',
		name: 'Kilim',
		category: 'tiles-textiles',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 8,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.45,
				max: 0.95,
				step: 0.05,
				default: 0.7
			},
			thickness: {
				type: 'number',
				min: 0.6,
				max: 1.8,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			layers: 4,
			size: 0.85,
			thickness: 1.3
		}
	},
	{
		id: 'orbits',
		name: 'Orbits',
		category: 'sky-weather',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			stretch: {
				type: 'number',
				min: 0.1,
				max: 0.75,
				step: 0.05,
				default: 0.45
			},
			angle: {
				type: 'number',
				min: -45,
				max: 45,
				step: 5,
				default: -20
			}
		},
		thumbParams: {
			layers: 4,
			stretch: 0.4
		}
	},
	{
		id: 'eclipse',
		name: 'Eclipse',
		category: 'sky-weather',
		params: {
			size: {
				type: 'number',
				min: 0.2,
				max: 0.7,
				step: 0.01,
				default: 0.42
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			spread: {
				type: 'number',
				min: 0.15,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			size: 0.52,
			spread: 0.7
		}
	},
	{
		id: 'comets',
		name: 'Comets',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			thickness: {
				type: 'number',
				min: 0.4,
				max: 2.2,
				step: 0.1,
				default: 1
			},
			angle: {
				type: 'number',
				min: 15,
				max: 65,
				step: 1,
				default: 35
			}
		},
		thumbParams: {
			density: 5,
			thickness: 1.5
		}
	},
	{
		id: 'zodiac-wheel',
		name: 'Zodiac Wheel',
		category: 'math',
		params: {
			layers: {
				type: 'number',
				min: 1,
				max: 4,
				step: 1,
				default: 3
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 2.5,
				step: 0.25,
				default: 1.25
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			layers: 2,
			thickness: 2,
			drift: 0.2
		}
	},
	{
		id: 'globe-graticule',
		name: 'Globe Graticule',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 16,
				step: 2,
				default: 8
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 3,
				step: 0.25,
				default: 1
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		},
		thumbParams: {
			density: 6,
			thickness: 2
		}
	},
	{
		id: 'big-glyph',
		name: 'Big Glyph',
		category: 'retro-digital',
		params: {
			size: {
				type: 'number',
				min: 0.8,
				max: 2.2,
				step: 0.05,
				default: 1.4
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			angle: {
				type: 'number',
				min: -24,
				max: 24,
				step: 1,
				default: -6
			}
		},
		thumbParams: {
			size: 1.6,
			drift: 0.4
		}
	},
	{
		id: 'alphabet-grid',
		name: 'Alphabet Grid',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 14,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.35,
				max: 0.95,
				step: 0.05,
				default: 0.6
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5,
			size: 0.72
		}
	},
	{
		id: 'morse-code',
		name: 'Morse Code',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 6,
				max: 18,
				step: 1,
				default: 11
			},
			thickness: {
				type: 'number',
				min: 0.35,
				max: 1.1,
				step: 0.05,
				default: 0.7
			},
			spread: {
				type: 'number',
				min: 0.5,
				max: 0.98,
				step: 0.02,
				default: 0.8
			}
		},
		thumbParams: {
			density: 7,
			thickness: 0.95,
			spread: 0.9
		}
	},
	{
		id: 'ampersand',
		name: 'Ampersand',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.45,
				max: 1.5,
				step: 0.05,
				default: 0.95
			},
			angle: {
				type: 'number',
				min: 0,
				max: 40,
				step: 2,
				default: 16
			}
		},
		thumbParams: {
			density: 6,
			size: 1.05,
			angle: 16
		}
	},
	{
		id: 'calligraphy-strokes',
		name: 'Calligraphy Strokes',
		category: 'lines-flow',
		params: {
			thickness: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			spread: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		},
		thumbParams: {
			thickness: 0.7,
			curve: 0.6,
			spread: 0.45
		}
	},
	{
		id: 'tangram',
		name: 'Tangram',
		category: 'geometry',
		params: {
			size: {
				type: 'number',
				min: 0.35,
				max: 0.95,
				step: 0.05,
				default: 0.75
			},
			spread: {
				type: 'number',
				min: 0,
				max: 0.22,
				step: 0.01,
				default: 0.06
			},
			angle: {
				type: 'number',
				min: -30,
				max: 30,
				step: 1,
				default: 0
			}
		},
		thumbParams: {
			size: 0.88,
			spread: 0.04,
			angle: 0
		}
	},
	{
		id: 'gears',
		name: 'Gears',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			thickness: {
				type: 'number',
				min: 0.15,
				max: 0.85,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5,
			size: 1.15,
			thickness: 0.55
		}
	},
	{
		id: 'piano-keys',
		name: 'Piano Keys',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 7,
				max: 28,
				step: 1,
				default: 14
			},
			height: {
				type: 'number',
				min: 0.45,
				max: 0.95,
				step: 0.05,
				default: 0.75
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			density: 10,
			height: 0.85,
			drift: 0.2
		}
	},
	{
		id: 'hot-air-balloons',
		name: 'Hot Air Balloons',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.1,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5,
			size: 1.3
		}
	},
	{
		id: 'paper-planes',
		name: 'Paper Planes',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		},
		thumbParams: {
			density: 5
		}
	},
	{
		id: 'knight-tour',
		name: 'Knight Tour',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 6,
				max: 16,
				step: 1,
				default: 10
			},
			thickness: {
				type: 'number',
				min: 0.06,
				max: 0.4,
				step: 0.02,
				default: 0.18
			},
			spread: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		},
		thumbParams: {
			density: 7,
			thickness: 0.26,
			spread: 0.6
		}
	},
	{
		id: 'fingerprint',
		name: 'Fingerprint',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 12,
				max: 32,
				step: 1,
				default: 20
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 1.6,
				step: 0.1,
				default: 1
			},
			focus: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			density: 12,
			thickness: 1.35
		}
	},
	{
		id: 'rumah-gadang',
		name: 'Rumah Gadang',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 5,
				step: 1,
				default: 3
			},
			height: {
				type: 'number',
				min: 0.3,
				max: 0.8,
				step: 0.05,
				default: 0.55
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			height: 0.65,
			softness: 0.3
		}
	},
	{
		id: 'stupa-terraces',
		name: 'Stupa Terraces',
		category: 'landscape',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 6,
				step: 1,
				default: 4
			},
			density: {
				type: 'number',
				min: 2,
				max: 5,
				step: 1,
				default: 3
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			layers: 3,
			density: 2,
			softness: 0.65
		}
	},
	{
		id: 'wayang-kulit',
		name: 'Wayang Kulit',
		category: 'landscape',
		params: {
			size: {
				type: 'number',
				min: 0.6,
				max: 1.25,
				step: 0.05,
				default: 0.9
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			size: 1.05,
			spread: 0.5,
			softness: 0.3
		}
	},
	{
		id: 'koi-pond',
		name: 'Koi Pond',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.1,
				default: 1
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5,
			size: 1.2,
			curve: 0.5
		}
	},
	{
		id: 'peacock-feathers',
		name: 'Peacock Feathers',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 7,
				max: 25,
				step: 2,
				default: 15
			},
			size: {
				type: 'number',
				min: 0.65,
				max: 1.2,
				step: 0.05,
				default: 0.95
			},
			spread: {
				type: 'number',
				min: 30,
				max: 80,
				step: 5,
				default: 55
			}
		},
		thumbParams: {
			density: 11,
			size: 1.05,
			spread: 60
		}
	},
	{
		id: 'murmuration',
		name: 'Murmuration',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 10,
				step: 1,
				default: 6
			},
			spread: {
				type: 'number',
				min: 0.5,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 4,
			spread: 1.1
		}
	},
	{
		id: 'jellyfish',
		name: 'Jellyfish',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.5,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 5,
			size: 1.2
		}
	},
	{
		id: 'dna-helix',
		name: 'DNA Helix',
		category: 'math',
		params: {
			density: {
				type: 'number',
				min: 8,
				max: 36,
				step: 1,
				default: 18
			},
			thickness: {
				type: 'number',
				min: 0.4,
				max: 2,
				step: 0.1,
				default: 1
			},
			angle: {
				type: 'number',
				min: 0,
				max: 90,
				step: 1,
				default: 28
			}
		},
		thumbParams: {
			density: 12,
			thickness: 1.4
		}
	},
	{
		id: 'subway-map',
		name: 'Subway Map',
		category: 'lines-flow',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 4,
				step: 1,
				default: 3
			},
			density: {
				type: 'number',
				min: 6,
				max: 14,
				step: 1,
				default: 9
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 1.8,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			layers: 3,
			density: 6,
			thickness: 1.4
		}
	},
	{
		id: 'greek-key',
		name: 'Greek Key',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 6
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 1.6,
				step: 0.1,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			density: 4,
			thickness: 1.2
		}
	},
	{
		id: 'paisley',
		name: 'Paisley',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.2,
				step: 0.05,
				default: 0.95
			},
			angle: {
				type: 'number',
				min: -60,
				max: 60,
				step: 5,
				default: 25
			}
		},
		thumbParams: {
			density: 3,
			size: 1.1
		}
	},
	{
		id: 'braille',
		name: 'Braille',
		category: 'retro-digital',
		params: {
			density: {
				type: 'number',
				min: 7,
				max: 16,
				step: 1,
				default: 11
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.35,
				step: 0.05,
				default: 0.95
			},
			spread: {
				type: 'number',
				min: 0.85,
				max: 1.6,
				step: 0.05,
				default: 1.15
			}
		},
		thumbParams: {
			density: 7,
			size: 1.1,
			spread: 1
		}
	},
	{
		id: 'apollonian-gasket',
		name: 'Apollonian Gasket',
		category: 'math',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 8,
				step: 1,
				default: 6
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 4,
				step: 0.25,
				default: 1.5
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		},
		thumbParams: {
			layers: 5,
			thickness: 2.25
		}
	},
	{
		id: 'vinyl-grooves',
		name: 'Vinyl Grooves',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 16,
				max: 64,
				step: 2,
				default: 36
			},
			size: {
				type: 'number',
				min: 0.55,
				max: 1.45,
				step: 0.05,
				default: 1
			},
			angle: {
				type: 'number',
				min: -90,
				max: 90,
				step: 5,
				default: -35
			}
		},
		thumbParams: {
			density: 18,
			size: 1.08,
			angle: -35
		}
	},
	{
		id: 'sheet-music',
		name: 'Sheet Music',
		category: 'lines-flow',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 10,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.7,
				max: 1.3,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.55,
				max: 0.98,
				step: 0.01,
				default: 0.86
			}
		},
		thumbParams: {
			density: 4,
			size: 1.15,
			spread: 0.92
		}
	},
	{
		id: 'cassette-tape',
		name: 'Cassette Tape',
		category: 'retro-digital',
		params: {
			size: {
				type: 'number',
				min: 0.55,
				max: 1,
				step: 0.05,
				default: 0.9
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			size: 1,
			spread: 0.8,
			drift: 0.5
		}
	},
	{
		id: 'guitar-strings',
		name: 'Guitar Strings',
		category: 'lines-flow',
		params: {
			amplitude: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			frequency: {
				type: 'number',
				min: 1,
				max: 5,
				step: 0.5,
				default: 2
			},
			thickness: {
				type: 'number',
				min: 0.4,
				max: 2.4,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			amplitude: 0.8,
			frequency: 1.5,
			thickness: 1.6
		}
	},
	{
		id: 'drum-kit',
		name: 'Drum Kit',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 5,
				max: 10,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.7,
				max: 1.25,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.75,
				max: 1.2,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 8,
			size: 1.1,
			spread: 0.95
		}
	},
	{
		id: 'metronome',
		name: 'Metronome',
		category: 'geometry',
		params: {
			angle: {
				type: 'number',
				min: 0,
				max: 35,
				step: 1,
				default: 18
			},
			size: {
				type: 'number',
				min: 0.45,
				max: 1,
				step: 0.05,
				default: 0.8
			},
			spread: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			angle: 24,
			size: 0.9,
			spread: 0.8
		}
	},
	{
		id: 'running-track',
		name: 'Running Track',
		category: 'geometry',
		params: {
			layers: {
				type: 'number',
				min: 4,
				max: 9,
				step: 1,
				default: 6
			},
			thickness: {
				type: 'number',
				min: 0.45,
				max: 1.7,
				step: 0.05,
				default: 1.15
			},
			angle: {
				type: 'number',
				min: -30,
				max: 30,
				step: 1,
				default: -5
			}
		},
		thumbParams: {
			layers: 4,
			thickness: 1.5,
			angle: -10
		}
	},
	{
		id: 'climbing-holds',
		name: 'Climbing Holds',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 6,
				max: 36,
				step: 1,
				default: 18
			},
			size: {
				type: 'number',
				min: 0.5,
				max: 1.8,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 12,
			size: 1.15,
			spread: 0.7
		}
	},
	{
		id: 'tennis-court',
		name: 'Tennis Court',
		category: 'geometry',
		params: {
			size: {
				type: 'number',
				min: 0.55,
				max: 1.25,
				step: 0.05,
				default: 0.9
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			drift: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			size: 1.05,
			spread: 0.65,
			drift: 0.35
		}
	},
	{
		id: 'swimming-lanes',
		name: 'Swimming Lanes',
		category: 'lines-flow',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			density: {
				type: 'number',
				min: 6,
				max: 40,
				step: 1,
				default: 18
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			layers: 4,
			density: 10,
			softness: 0.4
		}
	},
	{
		id: 'archery-target',
		name: 'Archery Target',
		category: 'geometry',
		params: {
			size: {
				type: 'number',
				min: 0.55,
				max: 1.35,
				step: 0.05,
				default: 1
			},
			density: {
				type: 'number',
				min: 1,
				max: 9,
				step: 1,
				default: 5
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.3
			}
		},
		thumbParams: {
			size: 1.1,
			density: 4,
			spread: 0.4
		}
	},
	{
		id: 'skate-ramp',
		name: 'Skate Ramp',
		category: 'landscape',
		params: {
			height: {
				type: 'number',
				min: 0.3,
				max: 0.75,
				step: 0.05,
				default: 0.5
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			height: 0.62,
			curve: 0.65,
			spread: 0.85
		}
	},
	{
		id: 'coffee-beans',
		name: 'Coffee Beans',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 16,
				step: 1,
				default: 9
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 6,
			size: 1.25,
			spread: 0.65
		}
	},
	{
		id: 'citrus-slices',
		name: 'Citrus Slices',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.45
			}
		},
		thumbParams: {
			density: 5,
			size: 1.15,
			spread: 0.5
		}
	},
	{
		id: 'ramen-bowl',
		name: 'Ramen Bowl',
		category: 'organic',
		params: {
			size: {
				type: 'number',
				min: 0.7,
				max: 1.3,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			size: 1.15,
			spread: 0.55,
			curve: 0.65
		}
	},
	{
		id: 'sushi-rolls',
		name: 'Sushi Rolls',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.55,
				max: 1.1,
				step: 0.05,
				default: 0.9
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.35
			}
		},
		thumbParams: {
			density: 4,
			size: 1,
			spread: 0.25
		}
	},
	{
		id: 'chili-peppers',
		name: 'Chili Peppers',
		category: 'organic',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 18,
				step: 1,
				default: 9
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 6,
			size: 1.1,
			curve: 0.6
		}
	},
	{
		id: 'mushroom-caps',
		name: 'Mushroom Caps',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			height: {
				type: 'number',
				min: 0.2,
				max: 0.9,
				step: 0.05,
				default: 0.5
			},
			spread: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 5,
			height: 0.5,
			spread: 1
		}
	},
	{
		id: 'train-tracks',
		name: 'Train Tracks',
		category: 'lines-flow',
		params: {
			curve: {
				type: 'number',
				min: -1,
				max: 1,
				step: 0.05,
				default: 0.4
			},
			density: {
				type: 'number',
				min: 0.5,
				max: 2,
				step: 0.1,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			curve: 0.5,
			density: 0.8,
			spread: 1.25
		}
	},
	{
		id: 'sailboats',
		name: 'Sailboats',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.1,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			density: 5,
			size: 1.25,
			softness: 0.45
		}
	},
	{
		id: 'airplane-windows',
		name: 'Airplane Windows',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 6,
				step: 1,
				default: 3
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			density: 3,
			size: 1.2,
			spread: 0.35
		}
	},
	{
		id: 'rocket-launch',
		name: 'Rocket Launch',
		category: 'sky-weather',
		params: {
			height: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			spread: {
				type: 'number',
				min: 0.4,
				max: 1.8,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			height: 0.72,
			softness: 0.3,
			spread: 1.3
		}
	},
	{
		id: 'tram-lines',
		name: 'Tram Lines',
		category: 'lines-flow',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 8,
				step: 1,
				default: 4
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			thickness: {
				type: 'number',
				min: 0.5,
				max: 2.2,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			density: 3,
			curve: 0.7,
			thickness: 1.7
		}
	},
	{
		id: 'paper-boats',
		name: 'Paper Boats',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 16,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.1,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			density: 5,
			size: 1.3,
			softness: 0.35
		}
	},
	{
		id: 'batik-truntum',
		name: 'Batik Truntum',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 5,
				max: 16,
				step: 1,
				default: 10
			},
			size: {
				type: 'number',
				min: 0.55,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		},
		thumbParams: {
			density: 6,
			size: 1.15,
			spread: 0.6
		}
	},
	{
		id: 'anyaman-pandan',
		name: 'Anyaman Pandan',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 14,
				step: 1,
				default: 7
			},
			thickness: {
				type: 'number',
				min: 0.6,
				max: 1,
				step: 0.05,
				default: 0.9
			},
			angle: {
				type: 'number',
				min: -45,
				max: 45,
				step: 1,
				default: 0
			}
		},
		thumbParams: {
			density: 4,
			thickness: 0.92
		}
	},
	{
		id: 'ukiran-toraja',
		name: 'Ukiran Toraja',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 6,
				step: 1,
				default: 3
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.3,
				step: 0.05,
				default: 1
			},
			thickness: {
				type: 'number',
				min: 0.02,
				max: 0.1,
				step: 0.005,
				default: 0.05
			}
		},
		thumbParams: {
			density: 2,
			size: 1,
			thickness: 0.07
		}
	},
	{
		id: 'motif-dayak',
		name: 'Motif Dayak',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 8,
				step: 1,
				default: 4
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.65
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.3,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 2,
			curve: 0.75,
			size: 1.05
		}
	},
	{
		id: 'tapis-lampung',
		name: 'Tapis Lampung',
		category: 'tiles-textiles',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 7,
				step: 1,
				default: 5
			},
			density: {
				type: 'number',
				min: 2,
				max: 6,
				step: 1,
				default: 3
			},
			thickness: {
				type: 'number',
				min: 0.6,
				max: 1.8,
				step: 0.1,
				default: 1
			}
		},
		thumbParams: {
			layers: 3,
			density: 2,
			thickness: 1.5
		}
	},
	{
		id: 'sasirangan',
		name: 'Sasirangan',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			spread: {
				type: 'number',
				min: 0.65,
				max: 1.35,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 3,
			curve: 0.7,
			spread: 1.15
		}
	},
	{
		id: 'gringsing',
		name: 'Gringsing',
		category: 'tiles-textiles',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.2,
				step: 0.05,
				default: 1
			},
			thickness: {
				type: 'number',
				min: 0.01,
				max: 0.09,
				step: 0.005,
				default: 0.035
			}
		},
		thumbParams: {
			density: 4,
			size: 1.05,
			thickness: 0.05
		}
	},
	{
		id: 'tenun-sumba',
		name: 'Tenun Sumba',
		category: 'tiles-textiles',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 8,
				step: 1,
				default: 5
			},
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			size: {
				type: 'number',
				min: 0.65,
				max: 1.2,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			layers: 4,
			density: 4,
			size: 1.1
		}
	},
	{
		id: 'southern-cross',
		name: 'Southern Cross',
		category: 'sky-weather',
		params: {
			size: {
				type: 'number',
				min: 0.5,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.3,
				max: 1,
				step: 0.05,
				default: 0.65
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			size: 1.25,
			spread: 0.8,
			softness: 0.45
		}
	},
	{
		id: 'milky-way-core',
		name: 'Milky Way Core',
		category: 'sky-weather',
		params: {
			angle: {
				type: 'number',
				min: -60,
				max: 60,
				step: 1,
				default: -32
			},
			density: {
				type: 'number',
				min: 2,
				max: 10,
				step: 1,
				default: 6
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 5,
			softness: 0.75
		}
	},
	{
		id: 'magellanic-clouds',
		name: 'Magellanic Clouds',
		category: 'sky-weather',
		params: {
			size: {
				type: 'number',
				min: 0.5,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		},
		thumbParams: {
			size: 1.15,
			spread: 0.65,
			softness: 0.4
		}
	},
	{
		id: 'aurora-australis',
		name: 'Aurora Australis',
		category: 'sky-weather',
		params: {
			amplitude: {
				type: 'number',
				min: 0.2,
				max: 2,
				step: 0.1,
				default: 1
			},
			layers: {
				type: 'number',
				min: 1,
				max: 6,
				step: 1,
				default: 3
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			amplitude: 1.4,
			layers: 3,
			softness: 0.3
		}
	},
	{
		id: 'carina-nebula',
		name: 'Carina Nebula',
		category: 'sky-weather',
		params: {
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			},
			density: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			}
		},
		thumbParams: {
			spread: 0.72,
			softness: 0.4
		}
	},
	{
		id: 'dominoes',
		name: 'Dominoes',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 5,
				max: 14,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.65,
				max: 1.35,
				step: 0.05,
				default: 1
			},
			angle: {
				type: 'number',
				min: 0,
				max: 60,
				step: 2,
				default: 36
			}
		},
		thumbParams: {
			density: 5,
			size: 1.1,
			angle: 42
		}
	},
	{
		id: 'kites',
		name: 'Kites',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.1,
				default: 1
			},
			curve: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 5,
			size: 1.25,
			curve: 0.7
		}
	},
	{
		id: 'snowflakes',
		name: 'Snowflakes',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 12,
				step: 1,
				default: 4
			},
			size: {
				type: 'number',
				min: 0.25,
				max: 1.3,
				step: 0.05,
				default: 0.7
			},
			thickness: {
				type: 'number',
				min: 0.2,
				max: 1,
				step: 0.05,
				default: 0.4
			}
		}
	},
	{
		id: 'spider-web',
		name: 'Spider Web',
		category: 'lines-flow',
		params: {
			density: {
				type: 'number',
				min: 5,
				max: 16,
				step: 1,
				default: 10
			},
			thickness: {
				type: 'number',
				min: 0.4,
				max: 2.4,
				step: 0.1,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.6,
				max: 1.4,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			density: 7,
			thickness: 1.6,
			spread: 1.05
		}
	},
	{
		id: 'abacus',
		name: 'Abacus',
		category: 'geometry',
		params: {
			layers: {
				type: 'number',
				min: 3,
				max: 10,
				step: 1,
				default: 6
			},
			density: {
				type: 'number',
				min: 4,
				max: 12,
				step: 1,
				default: 10
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.4,
				step: 0.05,
				default: 1
			}
		},
		thumbParams: {
			layers: 5,
			density: 7,
			size: 1.15
		}
	},
	{
		id: 'library-shelves',
		name: 'Library Shelves',
		category: 'geometry',
		params: {
			layers: {
				type: 'number',
				min: 2,
				max: 7,
				step: 1,
				default: 4
			},
			density: {
				type: 'number',
				min: 6,
				max: 30,
				step: 1,
				default: 16
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.5
			}
		},
		thumbParams: {
			layers: 3,
			density: 10,
			spread: 0.65
		}
	},
	{
		id: 'playing-cards',
		name: 'Playing Cards',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 8,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.7,
				max: 1.3,
				step: 0.05,
				default: 1
			},
			angle: {
				type: 'number',
				min: 0,
				max: 32,
				step: 1,
				default: 14
			}
		},
		thumbParams: {
			density: 3,
			size: 1.15,
			angle: 18
		}
	},
	{
		id: 'lanterns',
		name: 'Lanterns',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 16,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.05,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 5,
			size: 1.25
		}
	},
	{
		id: 'fireflies',
		name: 'Fireflies',
		category: 'sky-weather',
		params: {
			density: {
				type: 'number',
				min: 2,
				max: 10,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.4,
				max: 2.2,
				step: 0.1,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.6
			}
		},
		thumbParams: {
			density: 6,
			size: 1.8,
			softness: 0.55
		}
	},
	{
		id: 'hourglass',
		name: 'Hourglass',
		category: 'geometry',
		params: {
			size: {
				type: 'number',
				min: 0.45,
				max: 1,
				step: 0.05,
				default: 0.8
			},
			spread: {
				type: 'number',
				min: 0.6,
				max: 1.6,
				step: 0.05,
				default: 1
			},
			softness: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			size: 0.95,
			spread: 1.35,
			softness: 0.65
		}
	},
	{
		id: 'chess-pieces',
		name: 'Chess Pieces',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 4,
				max: 10,
				step: 1,
				default: 7
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.4,
				step: 0.05,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0.4,
				max: 1,
				step: 0.05,
				default: 0.7
			}
		},
		thumbParams: {
			density: 5,
			size: 1.05,
			spread: 0.8
		}
	},
	{
		id: 'umbrellas',
		name: 'Umbrellas',
		category: 'landscape',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 14,
				step: 1,
				default: 8
			},
			size: {
				type: 'number',
				min: 0.6,
				max: 1.5,
				step: 0.1,
				default: 1
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.75
			}
		},
		thumbParams: {
			density: 5,
			size: 1.15,
			spread: 0.9
		}
	},
	{
		id: 'keyholes',
		name: 'Keyholes',
		category: 'geometry',
		params: {
			density: {
				type: 'number',
				min: 3,
				max: 9,
				step: 1,
				default: 5
			},
			size: {
				type: 'number',
				min: 0.45,
				max: 1.25,
				step: 0.05,
				default: 0.85
			},
			spread: {
				type: 'number',
				min: 0,
				max: 1,
				step: 0.05,
				default: 0.55
			}
		},
		thumbParams: {
			density: 4,
			size: 1.05,
			spread: 0.65
		}
	}
];

/** Legacy tersembunyi: Diamonds keluar dari daftar, hash lama tetap persis. */
export const DIAMONDS_META: PatternMeta = {
	id: 'diamonds',
	name: 'Diamonds',
	category: 'tiles-textiles',
	params: {
		density: {
			type: 'number',
			min: 3,
			max: 10,
			step: 1,
			default: 5
		},
		size: {
			type: 'number',
			min: 0.2,
			max: 1,
			step: 0.05,
			default: 0.7
		},
		stretch: {
			type: 'number',
			min: 0.5,
			max: 1.8,
			step: 0.05,
			default: 1.2
		}
	}
};

const BY_ID = new Map([...PATTERN_META, DIAMONDS_META].map((p) => [p.id, p]));

/** Metadata satu pola termasuk Diamonds tersembunyi; undefined bila id tak dikenal. */
export function patternMeta(id: string): PatternMeta | undefined {
	return BY_ID.get(id);
}
