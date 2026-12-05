import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import { adapter } from './adapter';

/** CSP hashes of the inline scripts that src/hooks.server.ts adds to the pages (THM-04, NAV-11). */
const inlineScriptHashes = ['theme', 'lang-redirect', 'lang-404'].map(
	(name): `sha256-${string}` => {
		const source = readFileSync(new URL(`./src/lib/inline/${name}.js`, import.meta.url), 'utf8');
		return `sha256-${createHash('sha256').update(source).digest('base64')}`;
	}
);

/**
 * Ids that prerendered links point to before the element exists, by the page they point into
 * (`prerender.handleMissingId`). The navbar links to the Home sections that later sessions build, and
 * the skip link points to the <main> of Create, which gets its id from the Create page.
 * A session that adds one of these elements removes its id here, so that a link to a missing id
 * fails the build again. Any other missing id fails the build.
 */
const pendingIds: Record<string, readonly string[]> = {
	'/en/': ['preview', 'patterns', 'features', 'faq'],
	'/id/': ['preview', 'patterns', 'features', 'faq'],
	'/en/create/': ['main'],
	'/id/create/': ['main']
};

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			// Root-relative asset paths and links: Vercel serves 404.html at any requested path.
			paths: { relative: false },
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					'script-src': ['self', ...inlineScriptHashes],
					// 'unsafe-hashes' allows only the exact inline style of SvelteKit's route announcer
					'style-src': [
						'self',
						'unsafe-hashes',
						'sha256-S8qMpvofolR8Mpjy4kQvEm7m1q8clzU4dfDH0AmvZjo='
					],
					'img-src': ['self', 'data:', 'blob:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self']
				}
			},
			prerender: {
				entries: ['*', '/en/', '/id/', '/en/create/', '/id/create/'],
				handleMissingId: ({ path, id, referrers }) => {
					if (!pendingIds[path]?.includes(id)) {
						throw new Error(
							`No element with id="${id}" on ${path}, linked from ${referrers.join(', ')}. ` +
								`Only the ids in pendingIds in vite.config.ts are allowed to be missing.`
						);
					}
					console.warn(`handleMissingId: #${id} on ${path} is not built yet`);
				}
			}
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['tests/**/*.test.ts']
				}
			}
		]
	}
});
