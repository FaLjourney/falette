<script lang="ts">
	import { onMount } from 'svelte';
	import '../app.css';
	import Navbar from '#lib/components/Navbar.svelte';

	let { children } = $props();

	onMount(() => {
		// Reveal gagal-terbuka: tanpa JS konten tetap terlihat; dengan JS, animasi masuk.
		document.documentElement.classList.add('js');
		const els = document.querySelectorAll('.reveal');
		if (!('IntersectionObserver' in window)) {
			els.forEach((el) => el.classList.add('is-visible'));
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.isIntersecting) {
						e.target.classList.add('is-visible');
						observer.unobserve(e.target);
					}
				}
			},
			{ threshold: 0.08 }
		);
		els.forEach((el) => observer.observe(el));
		// Pengaman: apa pun yang terlewat observer tetap ditampilkan.
		const safety = setTimeout(() => els.forEach((el) => el.classList.add('is-visible')), 2500);
		return () => {
			observer.disconnect();
			clearTimeout(safety);
		};
	});
</script>

<Navbar />
<main>
	{@render children()}
</main>
