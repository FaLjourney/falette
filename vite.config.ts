import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3: konfigurasi (termasuk adapter) lewat plugin Vite, bukan svelte.config.js.
export default defineConfig({
	plugins: [
		sveltekit({
			// Opsi eksplisit di semua lingkungan, termasuk Vercel: mode zero-config
			// adapter-static menulis .vercel/output tanpa 404.html, sehingga URL
			// tak dikenal dilayani teks polos Vercel. Dengan fallback, build/404.html
			// (shell yang me-render +error.svelte dwibahasa dari URL) ikut terbit dan
			// Vercel menyajikannya sebagai halaman 404 kustom. Deploy membaca
			// vercel.json: framework null + outputDirectory "build".
			adapter: adapter({ pages: 'build', assets: 'build', fallback: '404.html', strict: true }),
			paths: { base: '', relative: false },
			// Hash tautan Studio → Create berisi keadaan desain, bukan id elemen.
			prerender: { handleMissingId: 'ignore' },
			// CSP hash: script inline hanya hydration SvelteKit + script tema
			// app.html (hash manual di bawah; hitung ulang bila app.html berubah).
			// Header vercel.json tetap longgar untuk file statis; irisan kedua
			// policy yang berlaku di halaman prerender.
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['none'],
					'base-uri': ['none'],
					'connect-src': ['self'],
					'font-src': ['self', 'data:'],
					'form-action': ['none'],
					'frame-src': ['none'],
					'img-src': ['self', 'blob:'],
					'manifest-src': ['none'],
					'media-src': ['none'],
					'object-src': ['none'],
					'script-src': ['self', 'sha256-3uLpcGZEQJ3qtb7bPbF7AGenjZJ7TWA/7RcaY+RW2s8='],
					'script-src-attr': ['none'],
					'style-src': ['self', 'unsafe-inline'],
					'worker-src': ['none']
				}
			}
		})
	],
	test: {
		include: ['src/**/*.test.ts']
	}
});
