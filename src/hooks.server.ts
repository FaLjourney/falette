import { langFromPath } from '#lib/lang.ts';

// Halaman /en/ di-prerender berbahasa Inggris; atribut lang mengikuti alamatnya.
export const handle = async ({
	event,
	resolve
}: {
	event: { url: URL };
	resolve: (
		event: { url: URL },
		opts: { transformPageChunk: (input: { html: string }) => string }
	) => Promise<Response>;
}) => {
	const lang = langFromPath(event.url.pathname);
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('<html lang="id">', `<html lang="${lang}">`)
	});
};
