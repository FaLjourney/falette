/** 36 palet kurasi. Panel menampilkan 12 pertama (lihat featuredPalettes). Warna HEX tanpa `#`, urutan slot terang (COL-05). */
export interface Palette {
	id: string;
	name: { id: string; en: string };
	colors: string[];
}

export const PALETTES: Palette[] = [
	{
		id: 'senja',
		name: { id: 'Senja', en: 'Dusk' },
		colors: ['ff6b6b', 'ff9ce0', '5b2be0', '3ecfea', 'ffc94a']
	},
	{
		id: 'laut',
		name: { id: 'Laut', en: 'Sea' },
		colors: ['009b97', '006978', '005890', '054182', '19315e']
	},
	{
		id: 'hutan',
		name: { id: 'Hutan', en: 'Forest' },
		colors: ['a3b18a', '588157', '3a5a40', '344e41', 'dad7cd']
	},
	{
		id: 'gurun',
		name: { id: 'Gurun', en: 'Desert' },
		colors: ['e9c46a', 'f4a261', 'e76f51', '9c6644', '6f4518']
	},
	{
		id: 'lavender',
		name: { id: 'Lavender', en: 'Lavender' },
		colors: ['cdb4db', 'ffc8dd', 'ffafcc', 'bde0fe', 'a2d2ff']
	},
	{
		id: 'arang',
		name: { id: 'Arang', en: 'Charcoal' },
		colors: ['f8f9fa', 'adb5bd', '6c757d', '343a40', '212529']
	},
	{
		id: 'koral',
		name: { id: 'Koral', en: 'Coral' },
		colors: ['ffb5a7', 'fcd5ce', 'f8edeb', 'f9dcc4', 'fec89a']
	},
	{
		id: 'tinta',
		name: { id: 'Tinta', en: 'Ink' },
		colors: ['14213d', '1d3557', '457b9d', 'a8dadc', 'f1faee']
	},
	{
		id: 'anggur',
		name: { id: 'Anggur', en: 'Grape' },
		colors: ['5a189a', '7b2cbf', '9d4edd', 'c77dff', 'e0aaff']
	},
	{
		id: 'matcha',
		name: { id: 'Matcha', en: 'Matcha' },
		colors: ['606c38', '283618', 'dda15e', 'bc6c25', 'fefae0']
	},
	{
		id: 'permen',
		name: { id: 'Permen', en: 'Candy' },
		colors: ['ff70a6', 'ff9770', 'ffd670', 'e9ff70', '70d6ff']
	},
	{
		id: 'batu',
		name: { id: 'Batu', en: 'Stone' },
		colors: ['8d99ae', '2b2d42', 'edf2f4', 'ef233c', 'd90429']
	},
	{
		id: 'fajar',
		name: { id: 'Fajar', en: 'Dawn' },
		colors: ['e5989b', 'ffb4a2', 'ffcdb2', 'b5838d', '6d6875']
	},
	{
		id: 'tropis',
		name: { id: 'Tropis', en: 'Tropical' },
		colors: ['06d6a0', '118ab2', 'ffd166', 'ef476f', '073b4c']
	},
	{
		id: 'sakura',
		name: { id: 'Sakura', en: 'Sakura' },
		colors: ['fb6f92', 'ff8fab', 'ffc2d1', 'ffe5ec', '590d22']
	},
	{
		id: 'mawar',
		name: { id: 'Mawar', en: 'Rose' },
		colors: ['641220', '85182a', 'a11d33', 'c71f37', 'e01e37']
	},
	{
		id: 'safir',
		name: { id: 'Safir', en: 'Sapphire' },
		colors: ['03045e', '0077b6', '00b4d8', '90e0ef', 'caf0f8']
	},
	{
		id: 'danau',
		name: { id: 'Danau', en: 'Lake' },
		colors: ['22577a', '38a3a5', '57cc99', '80ed99', 'c7f9cc']
	},
	{
		id: 'bambu',
		name: { id: 'Bambu', en: 'Bamboo' },
		colors: ['386641', '6a994e', 'a7c957', 'f2e8cf', 'bc4749']
	},
	{
		id: 'rempah',
		name: { id: 'Rempah', en: 'Spice' },
		colors: ['9b2226', 'ae2012', 'bb3e03', 'ca6702', 'ee9b00']
	},
	{
		id: 'madu',
		name: { id: 'Madu', en: 'Honey' },
		colors: ['ff4800', 'ff6d00', 'ff8500', 'ff9e00', 'ffbf69']
	},
	{
		id: 'mangga',
		name: { id: 'Mangga', en: 'Mango' },
		colors: ['ffbe0b', 'fb5607', 'ff006e', '8338ec', '3a86ff']
	},
	{
		id: 'bara',
		name: { id: 'Bara', en: 'Ember' },
		colors: ['370617', '6a040f', '9d0208', 'd00000', 'faa307']
	},
	{
		id: 'anggrek',
		name: { id: 'Anggrek', en: 'Orchid' },
		colors: ['7400b8', '6930c3', '5e60ce', '5390d9', '4ea8de']
	},
	{
		id: 'aurora',
		name: { id: 'Aurora', en: 'Aurora' },
		colors: ['10002b', '3c096c', '0096c7', '80ffdb', 'ff5d8f']
	},
	{
		id: 'galaksi',
		name: { id: 'Galaksi', en: 'Galaxy' },
		colors: ['0d0221', '261447', '451e3e', '851e3e', 'ff3860']
	},
	{
		id: 'neon',
		name: { id: 'Neon', en: 'Neon' },
		colors: ['00f5d4', '00bbf9', '9b5de5', 'f15bb5', 'fee440']
	},
	{
		id: 'retro',
		name: { id: 'Retro', en: 'Retro' },
		colors: ['e07a5f', '3d405b', '81b29a', 'f2cc8f', 'f4f1de']
	},
	{
		id: 'kabut',
		name: { id: 'Kabut', en: 'Mist' },
		colors: ['8e9aaf', 'cbc0d3', 'efd3d7', 'dee2ff', '5e6472']
	},
	{
		id: 'terakota',
		name: { id: 'Terakota', en: 'Terracotta' },
		colors: ['cb997e', 'ddbea9', 'b7b7a4', 'a5a58d', '6b705c']
	},
	{
		id: 'kopi',
		name: { id: 'Kopi', en: 'Coffee' },
		colors: ['582f0e', '7f4f24', '936639', 'b08968', 'ede0d4']
	},
	{
		id: 'denim',
		name: { id: 'Denim', en: 'Denim' },
		colors: ['0d1b2a', '1b263b', '415a77', '778da9', 'e0e1dd']
	},
	{
		id: 'batik',
		name: { id: 'Batik', en: 'Batik' },
		colors: ['3d2b1f', '7b4b2a', 'a9714b', 'd9a441', 'f1e3c6']
	},
	{
		id: 'keramik',
		name: { id: 'Keramik', en: 'Ceramic' },
		colors: ['003049', 'd62828', 'f77f00', 'fcbf49', 'eae2b7']
	},
	{
		id: 'pasir',
		name: { id: 'Pasir', en: 'Sand' },
		colors: ['e8d5b5', 'd4b483', 'c19a6b', '8a5a44', '5e503f']
	},
	{
		id: 'zamrud',
		name: { id: 'Zamrud', en: 'Emerald' },
		colors: ['004b23', '006400', '007200', '008000', '38b000']
	}
];

/**
 * Palet yang tampil di panel: 12 pertama, tetapi palet terpilih di luar
 * 12 itu menggantikan baris terakhir agar tetap terlihat terpilih
 * (seperti featuredPatterns). Sisanya lewat pemilih semua palet.
 */
export function featuredPalettes(selectedId: string, count = 12): Palette[] {
	const shown = PALETTES.slice(0, count);
	if (shown.some((p) => p.id === selectedId)) return shown;
	const selected = PALETTES.find((p) => p.id === selectedId);
	return selected ? [...shown.slice(0, count - 1), selected] : shown;
}
