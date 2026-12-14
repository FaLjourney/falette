/** 12 palet kurasi MVP. Warna HEX tanpa `#`, urutan slot terang (COL-05). */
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
	}
];
