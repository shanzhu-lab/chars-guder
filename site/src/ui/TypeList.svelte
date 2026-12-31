<script lang="ts">
	import { Select } from 'bits-ui';
	import { strings } from '../lib/i18n.svelte';
	import { TYPES } from '../lib/model';

	/**
	 * The types of a glyph as tags in a field, the main one first, with a menu to choose them
	 * from. A type chosen beyond the `most` there can be takes the place of the last.
	 */
	let {
		label,
		chosen,
		most,
		onchange
	}: {
		label: string;
		chosen: string[];
		most: number;
		onchange: (chosen: string[]) => void;
	} = $props();

	const s = $derived(strings());
	const nameOf = (type: string) => s.type[type as (typeof TYPES)[number]];
	let field = $state<HTMLElement | null>(null);

	function choose(types: string[]) {
		onchange(types.length > most ? [...types.slice(0, most - 1), types.at(-1)!] : types);
	}
</script>

<div class="field" role="group" aria-label={label} bind:this={field}>
	{#each chosen as type (type)}
		<span class="tag">
			<span lang="zh-Hant">{type}</span>
			{nameOf(type)}
			<button
				type="button"
				aria-label={s.removeKind(nameOf(type))}
				title={s.remove}
				onclick={() => onchange(chosen.filter((t) => t !== type))}
			>
				✕
			</button>
		</span>
	{/each}
	<Select.Root type="multiple" bind:value={() => chosen, choose}>
		<Select.Trigger aria-label={s.addKind}>
			{#snippet child({ props })}
				<button {...props} type="button" class="open">
					{#if chosen.length < most}＋ {s.addKind}{:else}<span class="more" aria-hidden="true">▾</span>{/if}
				</button>
			{/snippet}
		</Select.Trigger>
		<Select.Portal>
			<Select.Content customAnchor={field} sideOffset={4} align="start" preventScroll={false}>
				{#snippet child({ wrapperProps, props, open })}
					{#if open}
						<div {...wrapperProps}>
							<div {...props} class="menu">
								{#each TYPES as type (type)}
									<Select.Item value={type} label={nameOf(type)}>
										{#snippet child({ props, selected })}
											<div {...props} class="item">
												<span class="check" aria-hidden="true">{selected ? '✓' : ''}</span>
												<span lang="zh-Hant">{type}</span>
												{nameOf(type)}
											</div>
										{/snippet}
									</Select.Item>
								{/each}
							</div>
						</div>
					{/if}
				{/snippet}
			</Select.Content>
		</Select.Portal>
	</Select.Root>
</div>

<style>
	.field {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		padding: 0.35rem;
	}
	.tag {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
		padding: 0.2rem 0.3rem 0.2rem 0.6rem;
		border-radius: 6px;
		background: color-mix(in srgb, var(--ink) 9%, transparent);
		font-size: var(--text-sm);
	}
	.tag button,
	.open {
		border: 0;
		border-radius: 6px;
		background: none;
		color: var(--muted);
		font-size: var(--text-sm);
		cursor: pointer;
	}
	.tag button {
		padding: 0 0.3rem;
	}
	.open {
		flex: 1 0 auto;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		min-width: 2rem;
		padding: 0.2rem 0.4rem;
		text-align: left;
		white-space: nowrap;
	}
	.tag button:hover,
	.open:hover,
	.open[data-state='open'] {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.more {
		margin-left: auto;
	}
	.menu {
		z-index: 20;
		width: var(--bits-select-anchor-width);
		padding: 0.3rem;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: var(--surface);
		box-shadow: var(--shadow);
	}
	.item {
		display: grid;
		grid-template-columns: 1rem auto 1fr;
		align-items: baseline;
		gap: 0.5rem;
		padding: 0.4rem 0.5rem;
		border-radius: 6px;
		cursor: pointer;
		user-select: none;
	}
	.item[data-highlighted] {
		background: color-mix(in srgb, var(--ink) 9%, transparent);
	}
	.check {
		color: var(--accent);
		font-weight: 600;
	}
</style>
