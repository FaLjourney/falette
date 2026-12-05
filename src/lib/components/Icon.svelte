<script lang="ts">
	interface Props {
		name: 'sun' | 'moon' | 'menu' | 'chevron' | 'external';
	}

	let { name }: Props = $props();
</script>

<!-- Line icons of the design system: 2 px stroke at the size they are drawn, square ends, mitred joins. -->
{#if name === 'sun'}
	<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
		<circle cx="9" cy="9" r="3.5" />
		<path
			d="M9 1.5v2M9 14.5v2M1.5 9h2M14.5 9h2M3.7 3.7l1.4 1.4M12.9 12.9l1.4 1.4M3.7 14.3l1.4-1.4M12.9 5.1l1.4-1.4"
		/>
	</svg>
{:else if name === 'moon'}
	<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
		<path d="M15 10.6A6.6 6.6 0 0 1 7.4 3a6.6 6.6 0 1 0 7.6 7.6Z" />
	</svg>
{:else if name === 'menu'}
	<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
		<path d="M3 6h14M3 10h14M3 14h14" />
	</svg>
{:else if name === 'chevron'}
	<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
		<path d="M3 5l4 4 4-4" />
	</svg>
{:else}
	<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
		<path d="M3 9L9 3M4.5 3H9V7.5" />
	</svg>
{/if}

<style>
	svg {
		display: block;
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2px;
		stroke-linecap: square;
		stroke-linejoin: miter;
	}
</style>
