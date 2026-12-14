import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3: konfigurasi (termasuk adapter) lewat plugin Vite, bukan svelte.config.js.
export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ pages: 'build', assets: 'build', fallback: undefined, strict: true })
		})
	],
	test: {
		include: ['src/**/*.test.ts']
	}
});
