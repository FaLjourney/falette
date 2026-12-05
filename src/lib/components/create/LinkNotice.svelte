<script lang="ts">
	import type { Translate } from '#lib/i18n/index.ts';
	import type { NoticeKind } from './design.svelte.ts';

	interface Props {
		kinds: readonly NoticeKind[];
		t: Translate;
		onclose: () => void;
	}

	let { kinds, t, onclose }: Props = $props();
</script>

<!-- A plain box until the Notice component exists (PRD Appendix B: no title, closable). -->
<div class="notice" role="alert">
	<div class="messages">
		{#each kinds as kind (kind)}
			<p>{t(kind === 'version' ? 'create.notice.version' : 'create.notice.unknownPattern')}</p>
		{/each}
	</div>
	<button type="button" onclick={onclose}>{t('create.notice.close')}</button>
</div>

<style>
	.notice {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-3);
		margin-block-end: var(--space-4);
		padding: var(--space-3);
		border: 4px solid var(--color-border-strong);
		background: var(--color-surface);
	}

	.messages {
		display: grid;
		gap: var(--space-2);
	}

	p {
		margin: 0;
	}

	button {
		flex: none;
		min-inline-size: 44px;
		min-block-size: 44px;
		padding-inline: var(--space-3);
		border: 1px solid var(--color-border-strong);
		background: var(--color-bg);
		color: var(--color-text);
		font: inherit;
		cursor: pointer;
	}
</style>
