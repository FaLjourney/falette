<script lang="ts">
	const features = [
		{
			n: '01',
			title: 'Seed yang bisa diulang',
			body: 'Desain yang kamu suka tidak hilang. Catat seed-nya, dan wallpaper yang sama persis bisa dibuat lagi kapan pun.'
		},
		{
			n: '02',
			title: 'Bandingkan terang / gelap',
			body: 'Satu desain tampil dalam dua suasana sekaligus, digeser dengan slider — tanpa mengganti pola atau palet.'
		},
		{
			n: '03',
			title: 'Acak tanpa takut',
			body: 'Tombol Acak selalu ditemani Undo. Bereksperimen sebebasnya, kembali semudahnya.'
		},
		{
			n: '04',
			title: 'Galeri yang tenang',
			body: 'Seratus pola dalam grid yang bersih dengan filter keluarga dan mode. Klik satu kartu, polanya langsung termuat di Studio.'
		},
		{
			n: '05',
			title: 'Sepenuhnya di browser',
			body: 'Tidak ada akun, tidak ada unggahan. Pola digambar di perangkatmu sendiri, jadi cepat dan privat.'
		},
		{
			n: '06',
			title: 'SVG yang ringan',
			body: 'Unduh atau salin kode SVG langsung dari Studio — tajam di ukuran apa pun dan mudah diedit lagi.'
		}
	];
</script>

<section id="features" class="reveal">
	<div class="wrap">
		<p class="eyebrow">Features</p>
		<h2>Kecil, cepat, dan jujur</h2>
		<div class="grid">
			{#each features as f (f.n)}
				<article>
					<span class="num">{f.n}</span>
					<h3>{f.title}</h3>
					<p>{f.body}</p>
				</article>
			{/each}
		</div>
	</div>
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1.2rem;
		margin-top: 2rem;
	}
	article {
		padding: 1.6rem;
		background: var(--surface);
		border: 2px solid var(--border);
		border-radius: 22px;
	}
	.num {
		font-family: var(--font-mono);
		font-weight: 600;
		color: var(--coral);
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.8rem;
	}
	p {
		color: var(--muted);
		margin: 0;
	}
	@media (max-width: 900px) {
		.grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 600px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
