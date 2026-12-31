<script lang="ts">
	import { strings } from '../lib/i18n.svelte';
	import { roleKind, type Part } from '../lib/model';

	/** A part as Guzi labels it: its glyph, what it does, what it means and how it reads. */
	let { part, selected = false, onclick }: { part: Part; selected?: boolean; onclick?: () => void } = $props();
	const s = $derived(strings());
	const look = $derived(['pill', roleKind(part.role), part.role.endsWith('?') && 'uncertain']);
</script>

{#snippet said()}
	{#if part.char === null}
		<span class="meaning">„{part.meaning ?? ''}“</span>
		{#if part.glyph}<span lang="zh">{part.glyph}</span>{/if}
	{:else}
		<span class="glyphs" lang="zh">
			{#if part.older}{part.older}<span class="arrow">→</span>{/if}{#if part.full}{part.full}<span class="arrow">
					→
				</span>{/if}{part.char}{#if part.variant}/{part.variant}{/if}
		</span>
	{/if}
	<span class="said">
		<span class="role">{s.role(part.role)}</span>
		{#if part.char !== null && part.meaning}<span class="meaning">„{part.meaning}“</span>{/if}
		{#if part.reading}<span class="meaning">{part.reading}</span>{/if}
		{#if part.parent}<span class="form">{s.inside} <span lang="zh">{part.parent}</span></span>
		{:else if part.form}<span class="form">{s.formShort[part.form]}</span>{/if}
	</span>
{/snippet}

{#if onclick}
	<button type="button" class={[...look, selected && 'selected']} aria-pressed={selected} {onclick}>
		{@render said()}
	</button>
{:else}
	<span class={look}>{@render said()}</span>
{/if}

<style>
	.pill {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: var(--text-sm);
		text-align: left;
		padding: 0.1rem 0.7rem 0.1rem 0.5rem;
		border-radius: 1.2rem;
		background: var(--kind-soft);
		color: var(--kind-ink);
		border: 1px solid transparent;
	}
	button.pill {
		cursor: pointer;
	}
	.uncertain {
		border-style: dashed;
		border-color: currentColor;
	}
	button.pill:hover,
	.selected {
		background-image: linear-gradient(
			color-mix(in srgb, currentColor 12%, transparent),
			color-mix(in srgb, currentColor 12%, transparent)
		);
	}
	.selected {
		box-shadow: 0 0 0 2px var(--kind);
	}
	.said {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 0.4rem;
	}
	.role {
		white-space: nowrap;
	}
	.meaning {
		color: var(--ink);
	}
	.form {
		color: var(--muted);
	}
	.arrow {
		margin: 0 0.1rem;
		color: var(--muted);
	}
	[lang] {
		font-size: var(--text-xl);
		color: var(--ink);
		white-space: nowrap;
	}
	.form [lang] {
		font-size: inherit;
		color: inherit;
	}
</style>
