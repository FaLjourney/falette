// Semua halaman dibuat saat build (adapter-static), tanpa server.
export const prerender = true;
// URL selalu berakhiran garis miring (/create/) agar tautan navbar
// terhubung benar di GitHub Pages (create/index.html, bukan create.html).
export const trailingSlash = 'always';
