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
	const lang = event.url.pathname.startsWith('/en/') ? 'en' : 'id';
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('<html lang="id">', `<html lang="${lang}">`)
	});
};
