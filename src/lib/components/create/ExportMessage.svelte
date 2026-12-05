<script lang="ts">
	import type { Size } from '../../engine/types';
	import type { Translate } from '#lib/i18n/index.ts';

	interface Props {
		/** `tooLarge` carries the design's size (EXP-06); `failed` is a PNG that could not be made (EXP-07). */
		message: { kind: 'tooLarge'; size: Size } | { kind: 'failed' } | null;
		t: Translate;
		/** ID of the too-large status, which Download points to while it is off. */
		id: string;
	}

	let { message, t, id }: Props = $props();
</script>

<!-- Title and body are the two lines of the PRD 8.7 text table. A size that does not fit is a state
     the page is in, so it is a status; a PNG that could not be made is an alert. Both regions are
     always in the page and only their content changes, so screen readers announce it without focus
     moving. The full box with its two actions comes in session 10. -->
<div role="status" {id}>
	{#if message?.kind === 'tooLarge'}
		<div class="message">
			<b
				>{t('create.export.tooLargeTitle', {
					width: message.size.width,
					height: message.size.height
				})}</b
			>
			<span>{t('create.export.tooLargeBody')}</span>
		</div>
	{/if}
</div>
<div role="alert">
	{#if message?.kind === 'failed'}
		<div class="message failed">
			<b>{t('create.export.failedTitle')}</b>
			<span>{t('create.export.failedBody')}</span>
		</div>
	{/if}
</div>

<style>
	/* A colour field: the same in both themes, with its own ink (docs/design-system/implementation.md). */
	.message {
		color-scheme: only light;
		display: flex;
		flex-direction: column;
		gap: calc(var(--space-1) / 2);
		padding: var(--space-3);
		border: 4px solid var(--color-on-field);
		background: var(--color-honey);
		color: var(--color-on-field);
		font-size: 0.875rem;
		line-height: 1.45;
		overflow-wrap: break-word;
	}

	.failed {
		background: var(--color-coral);
	}
</style>
