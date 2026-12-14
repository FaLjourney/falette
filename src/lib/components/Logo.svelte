<script lang="ts">
	let { size = 30 }: { size?: number } = $props();
</script>

<!-- Logo resmi: F geometris balok + kotak koral terpisah di kanan bawah.
     F mengikuti currentColor (hitam di terang, putih di gelap), koral tetap. -->
<svg height={size} viewBox="0 0 621 584" aria-hidden="true" focusable="false" class="logo-mark">
	<path fill="currentColor" d="M0 0h511v145H182v74h219v146H182v219H0z" />
	<rect x="439" y="402" width="182" height="182" fill="#FF6B6B" />
</svg>
