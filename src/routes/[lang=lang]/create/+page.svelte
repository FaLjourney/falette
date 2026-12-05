<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import Alternates from '#lib/components/Alternates.svelte';
	import { browserEnvironment, createDesignState } from '#lib/components/create/design.svelte.ts';
	import LinkNotice from '#lib/components/create/LinkNotice.svelte';
	import Preview from '#lib/components/create/Preview.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const designState = createDesignState(browserEnvironment());
	let main: HTMLElement;

	onMount(() => {
		void designState.init();
		return () => designState.destroy();
	});

	// Our own hash writes are shallow navigations and pass here too; only a navigation to another
	// URL needs the writes held back until it has landed (SHR-01).
	beforeNavigate(({ shallow, complete }) => {
		if (shallow) return;
		const release = designState.hold();
		complete.then(release, release);
	});

	// The close button disappears with the box, so focus goes to the page instead of the top.
	function closeNotices() {
		designState.dismissNotices();
		main.focus();
	}
</script>

<svelte:head>
	<title>{data.t('meta.create.title')}</title>
	<meta name="description" content={data.t('meta.create.description')} />
</svelte:head>
<Alternates path="create/" />

<main id="main" tabindex="-1" bind:this={main}>
	<h1>{data.t('create.heading')}</h1>
	{#if designState.notices.length > 0}
		<LinkNotice kinds={designState.notices} t={data.t} onclose={closeNotices} />
	{/if}
	<Preview design={designState.design} pattern={designState.pattern} t={data.t} />
</main>

<style>
	main {
		padding: var(--space-5);
	}

	/* The ring of the full-width page sits inside it, or three of its sides fall off the screen. */
	main:focus-visible {
		outline-offset: -2px;
	}

	/* Hidden but still the page's heading for screen readers. */
	h1 {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
