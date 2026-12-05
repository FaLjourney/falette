<script lang="ts">
	import type { ParamDef, ParamValue } from '#lib/engine/types.ts';
	import type { Translate } from '#lib/i18n/index.ts';
	import type { Language } from '../../../params/lang';
	import { formatParam, optionLabel, paramFormat, paramLabel } from './param-text';
	import { radioKeydown } from './radio-group';

	interface Props {
		t: Translate;
		lang: Language;
		pattern: string;
		key: string;
		def: ParamDef;
		value: ParamValue;
		/** A new value; `live` while a slider is dragged (SHR-01, answer 3). */
		onchange: (value: ParamValue, live: boolean) => void;
	}

	let { t, lang, pattern, key, def, value, onchange }: Props = $props();

	const label = $derived(paramLabel(t, pattern, key));
	const shown = $derived(formatParam(value, paramFormat(key, def), lang));
	const id = $derived(`param-${pattern}-${key}`);
</script>

<!-- One param of the selected pattern (PAT-02): a slider for a number, a segment for a choice
     (docs/design-system/components: Field, Choice). -->
{#if def.type === 'number'}
	<label class="slider">
		<span class="head">
			<span class="name">{label}</span>
			<span class="value" aria-hidden="true">{shown}</span>
		</span>
		<!-- Every step is live: `change` also fires on each arrow-key step, so it cannot mark the end
		     of a drag; the last value is always written (plan, SHR-01). -->
		<input
			type="range"
			min={def.min}
			max={def.max}
			step={def.step}
			{value}
			aria-valuetext={shown}
			oninput={(event) => onchange(event.currentTarget.valueAsNumber, true)}
		/>
	</label>
{:else}
	<div class="choice">
		<span class="name" id="{id}-label">{label}</span>
		<div class="options" role="radiogroup" aria-labelledby="{id}-label">
			{#each def.options as option (option)}
				<button
					type="button"
					role="radio"
					class="type-control"
					aria-checked={value === option}
					tabindex={value === option ? 0 : -1}
					onclick={() => onchange(option, false)}
					onkeydown={radioKeydown}
				>
					{optionLabel(t, pattern, key, option)}
				</button>
			{/each}
		</div>
	</div>
{/if}

<style>
	.slider {
		display: flex;
		flex-direction: column;
		gap: calc(var(--space-1) / 2);
		font-size: 0.875rem;
	}

	.head {
		display: flex;
		justify-content: space-between;
		gap: var(--space-2);
	}

	.value {
		color: var(--color-text-muted);
		font-variant-numeric: tabular-nums;
	}

	input {
		inline-size: 100%;
		block-size: 44px;
		margin: 0;
		accent-color: var(--color-accent);
	}

	.choice {
		display: flex;
		flex-direction: column;
		gap: calc(var(--space-1) * 1.5);
		font-size: 0.875rem;
	}

	.options {
		display: flex;
	}

	button {
		flex: 1;
		min-block-size: 44px;
		padding: 0 var(--space-2);
		border: 2px solid var(--color-border-strong);
		background: var(--color-surface);
		color: var(--color-text);
		font-family: inherit;
		cursor: pointer;
	}

	button + button {
		border-inline-start-width: 0;
	}

	button[aria-checked='true'] {
		background: var(--color-accent);
		color: var(--color-on-accent);
	}

	@media (hover: hover) {
		button[aria-checked='false']:hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		button:active {
			translate: 2px 2px;
		}
	}

	/* Short desktop screens: one line per slider, label 104 px, slider, value 40 px (Field, B6). */
	@media (min-width: 1024px) and (max-height: 879px) {
		.slider {
			display: grid;
			grid-template-columns: 104px minmax(0, 1fr) 40px;
			align-items: center;
			gap: 0 var(--space-2);
		}

		.head {
			display: contents;
		}

		.value {
			order: 3;
			text-align: end;
		}

		input {
			order: 2;
		}
	}

	/* 32 px with a mouse; a touch screen keeps the 44 px target (answer 6). */
	@media (min-width: 1024px) and (max-height: 879px) and (pointer: fine) {
		input {
			block-size: 32px;
		}
	}

	@media (forced-colors: active) {
		button[aria-checked='true'] {
			outline: 3px solid Highlight;
			outline-offset: -3px;
		}

		button[aria-checked='true']:focus-visible {
			outline-offset: 2px;
		}
	}
</style>
