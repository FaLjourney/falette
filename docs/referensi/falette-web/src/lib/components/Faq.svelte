<script lang="ts">
	const faqs = [
		{
			q: 'Apakah Falette gratis dan perlu akun?',
			a: 'Gratis, dan tidak perlu akun. Semua pola digambar langsung di browser kamu — tidak ada yang diunggah ke server.'
		},
		{
			q: 'Apa itu seed?',
			a: 'Seed adalah kode pendek yang menentukan hasil acak pola. Seed yang sama dengan pola dan palet yang sama selalu menghasilkan wallpaper yang sama persis, jadi desain favoritmu bisa dibuat ulang kapan pun.'
		},
		{
			q: 'Bisakah mengunduh PNG atau ukuran custom?',
			a: 'Bisa — di halaman Create. Studio di Home ini untuk mencoba pola dan mengunduh SVG; ekspor PNG, ukuran perangkat persis, dan ukuran custom tersedia di Create.'
		},
		{
			q: 'Apa beda tema website dan mode wallpaper?',
			a: 'Tema website mengubah tampilan halaman ini (tombol matahari/bulan di navbar). Mode Terang/Gelap/Bandingkan mengubah wallpaper-nya sendiri. Keduanya berdiri sendiri.'
		}
	];
</script>

<section id="faq" class="reveal">
	<div class="wrap narrow">
		<p class="eyebrow">FAQ</p>
		<h2>Sering ditanyakan</h2>
		<div class="list">
			{#each faqs as f (f.q)}
				<details>
					<summary>{f.q}</summary>
					<p>{f.a}</p>
				</details>
			{/each}
		</div>
		<p class="licence">
			Wallpaper yang kamu buat bebas dipakai untuk keperluan pribadi maupun komersial, termasuk
			dijual sebagai bagian dari karyamu sendiri.
		</p>
	</div>
</section>

<style>
	.narrow {
		width: min(780px, 100% - 2.5rem);
	}
	.list {
		display: grid;
		gap: 0.8rem;
		margin-top: 1.8rem;
	}
	details {
		padding: 1.1rem 1.3rem;
		background: var(--surface);
		border: 2px solid var(--border);
		border-radius: 16px;
	}
	summary {
		font-weight: 800;
		cursor: pointer;
		min-height: 44px;
		display: flex;
		align-items: center;
	}
	details p {
		color: var(--muted);
		margin: 0.6rem 0 0;
	}
	.licence {
		margin-top: 1.6rem;
		color: var(--muted);
		font-size: 0.94rem;
	}
</style>
