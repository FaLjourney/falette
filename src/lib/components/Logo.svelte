<script lang="ts">
	let { size = 28 }: { size?: number } = $props();
</script>

<!-- Logo resmi: F geometris balok + kotak koral terpisah di kanan bawah.
     F mengikuti currentColor (hitam di terang, putih di gelap), koral tetap. -->
<svg
	width={size}
	height={size}
	viewBox="0 0 1024 1024"
	aria-hidden="true"
	focusable="false"
	class="logo"
>
	<path fill="currentColor" d="M219 219h182v586H219zM401 219h330v146H401zM401 438h220v146H401z" />
	<rect x="659" y="623" width="182" height="182" fill="#ff6b6b" />
</svg>

<style>
	.logo {
		display: block;
		flex: none;
	}
</style>
