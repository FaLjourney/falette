import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3: konfigurasi (termasuk adapter) lewat plugin Vite, bukan svelte.config.js.
export default defineConfig({
	plugins: [
		sveltekit({
			// Di Vercel adapter-static harus tanpa opsi agar mode zero-config-nya
			// menulis .vercel/output; opsi eksplisit mematikannya dan deploy gagal.
			adapter: process.env.VERCEL
				? adapter()
				: adapter({ pages: 'build', assets: 'build', fallback: '404.html', strict: true }),
			paths: { base: '', relative: false },
			// Hash tautan Studio → Create berisi keadaan desain, bukan id elemen.
			prerender: { handleMissingId: 'ignore' }
		})
	],
	test: {
		include: ['src/**/*.test.ts']
	}
});
