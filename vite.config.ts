import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3: konfigurasi (termasuk adapter) lewat plugin Vite, bukan svelte.config.js.
export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ pages: 'build', assets: 'build', fallback: '404.html', strict: true }),
			// BASE_PATH=/falette saat deploy GitHub Pages; kosong di Vercel/lokal.
			paths: { base: (process.env.BASE_PATH ?? '') as '' | `/${string}`, relative: false },
			// Hash tautan Studio → Create berisi keadaan desain, bukan id elemen.
			prerender: { handleMissingId: 'ignore' }
		})
	],
	test: {
		include: ['src/**/*.test.ts']
	}
});
