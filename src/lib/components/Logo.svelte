<script lang="ts">
	let { size = 30 }: { size?: number } = $props();
</script>

<!-- Logo Valchora: V geometris balok + kotak koral terpisah di kanan bawah.
     V mengikuti currentColor (hitam di terang, putih di gelap), koral tetap. -->
<svg height={size} viewBox="0 0 621 584" aria-hidden="true" focusable="false" class="logo-mark">
	<path fill="currentColor" d="M0 0h145l110 355L366 0h145L328 584H183z" />
	<rect x="439" y="402" width="182" height="182" fill="#FF6B6B" />
</svg>
