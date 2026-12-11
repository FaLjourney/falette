<script lang="ts">
	const steps = [
		{
			n: '1',
			title: 'Pilih pola & palet',
			body: 'Mulai dari Arcs, Hills, Waves, atau Gradient, lalu pilih palet terkurasi yang suasananya cocok.',
			ui: ['Arcs', 'Hills', 'Waves']
		},
		{
			n: '2',
			title: 'Acak sampai klik',
			body: 'Tekan Acak, atur layers, bandingkan terang dan gelap. Seed menyimpan setiap hasil yang kamu suka.',
			ui: ['Seed · falette-1', 'Terang | Gelap | Bandingkan']
		},
		{
			n: '3',
			title: 'Unduh & pasang',
			body: 'Ambil SVG-nya dari Studio, atau lanjut ke halaman Create untuk ukuran perangkat yang persis.',
			ui: ['Unduh SVG', 'Salin kode SVG']
		}
	];
</script>

<section id="cara-kerja" class="reveal">
	<div class="wrap">
		<p class="eyebrow">Cara Kerja</p>
		<h2>Tiga langkah, selesai</h2>
		<div class="grid">
			{#each steps as s (s.n)}
				<article>
					<div class="mock" aria-hidden="true">
						{#each s.ui as row (row)}<span>{row}</span>{/each}
					</div>
					<span class="num">Langkah {s.n}</span>
					<h3>{s.title}</h3>
					<p>{s.body}</p>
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
		background: var(--surface-2);
		border: 2px solid var(--border);
		border-radius: 22px;
	}
	.mock {
		display: grid;
		gap: 0.5rem;
		padding: 1rem;
		margin-bottom: 1.2rem;
		background: var(--surface);
		border: 2px solid var(--border);
		border-radius: 14px;
		font-family: var(--font-mono);
		font-size: 0.8rem;
	}
	.mock span {
		padding: 0.45rem 0.7rem;
		border-radius: 8px;
		background: var(--bg);
		border: 1px solid var(--border);
	}
	.num {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--purple);
	}
	:global([data-theme='dark']) .num {
		color: var(--pink);
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.5rem;
	}
	p {
		color: var(--muted);
		margin: 0;
	}
	@media (max-width: 820px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
