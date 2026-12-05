<script lang="ts">
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { theme, toggleTheme, watchTheme } from './theme.svelte';

	interface Props {
		/** Name of the button; it stays the same in both themes (THM-05). */
		label: string;
	}

	let { label }: Props = $props();

	$effect(watchTheme);
</script>

<!-- aria-pressed is only set once the theme is known: before that, data-theme belongs to the browser. -->
<IconButton
	aria-label={label}
	aria-pressed={theme.ready ? theme.dark : undefined}
	onclick={toggleTheme}
>
	<span class="sun"><Icon name="sun" /></span>
	<span class="moon"><Icon name="moon" /></span>
</IconButton>

<style>
	.moon,
	:global(:root[data-theme='dark']) .sun {
		display: none;
	}

	:global(:root[data-theme='dark']) .moon {
		display: block;
	}
</style>
