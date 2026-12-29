<script lang="ts">
	import { strings } from '../lib/i18n.svelte';
	import type { Block, Entry } from '../lib/model';
	import { layersOf, ownerOf, platesOf, readingsOf, type Lit, type Plate } from '../lib/view';
	import Glyph from './Glyph.svelte';
	import Pill from './Pill.svelte';

	/**
	 * The head of an entry as Guzi's page shows it: its glyphs stroke by stroke, its readings,
	 * its type and its parts. With `onselect` the parts can be chosen, by their labels and their strokes, with `onfact` the
	 * readings and the type, `onhover` hears which part the pointer is on, and `lit` rings what an editor speaks of.
	 */
	let {
		entry,
		block,
		selected = null,
		lit = null,
		onselect,
		onfact,
		onhover
	}: {
		entry: Entry;
		block: Block;
		selected?: number | null;
		lit?: Lit;
		onselect?: (part: number) => void;
		onfact?: (what: 'readings' | 'kind') => void;
		onhover?: (part: number | null) => void;
	} = $props();

	const s = $derived(strings());
	const plates = $derived(platesOf(entry, block));
	const readings = $derived(readingsOf(entry, block));
	const kind = $derived(s.kindOf(block));

	function choose(plate: Plate, k: number) {
		const part = ownerOf(plate, block, k);
		if (part !== null) onselect?.(part);
	}
</script>

<div class="frame">
	<header class="hero">
		<div class="glyphs">
			{#each plates as plate (plate.glyph + plate.is)}
				<figure>
					<div class={['plate', plate.is]}>
						<Glyph
							glyph={plate.glyph}
							lang={plate.lang}
							layers={layersOf(plate, block, selected)}
							onhover={onhover && ((k) => onhover(k === null ? null : ownerOf(plate, block, k)))}
							onstroke={onselect && ((k) => choose(plate, k))}
							label={s.strokeLabel}
						/>
					</div>
					{#if plate.is !== 'today'}<figcaption>{plate.is === 'long' ? s.longForm : s.otherForm}</figcaption>{/if}
				</figure>
			{/each}
		</div>

		<div class="facts">
			<p class="rank">Nr. {entry.rank}</p>
			{#snippet said()}
				{#if readings.length}
					<dl class="readings">
						{#each readings as r (r.pinyin)}
							<div>
								<dt>{r.pinyin}</dt>
								<dd>{r.gloss ?? ''}</dd>
							</div>
						{/each}
					</dl>
				{:else}
					<span class="none">{s.noReadings}</span>
				{/if}
			{/snippet}
			{#snippet type()}
				<span class={['type', !kind && 'none']}>{kind ?? s.noKind}</span>
			{/snippet}
			{#if onfact}
				<button
					type="button"
					class={['fact', lit === 'readings' && 'lit']}
					title={s.editReadings}
					onclick={() => onfact('readings')}
				>
					{@render said()}
				</button>
				<button
					type="button"
					class={['fact', lit === 'kind' && 'lit']}
					title={s.editKind}
					onclick={() => onfact('kind')}
				>
					{@render type()}
				</button>
			{:else}
				<div class="fact">{@render said()}</div>
				<div class="fact">{@render type()}</div>
			{/if}
			{#if block.parts.length}
				<ul class="components">
					{#each block.parts as part, i (i)}
						<li
							class={[lit === 'part' && selected === i && 'lit']}
							onpointerenter={() => onhover?.(i)}
							onpointerleave={() => onhover?.(null)}
						>
							<Pill {part} selected={selected === i} onclick={onselect && (() => onselect(i))} />
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</header>
</div>

<style>
	.frame {
		container-type: inline-size;
	}
	.lit {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		border-radius: 1.4rem;
	}
	.hero {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
	}
	.glyphs {
		--glyph: clamp(4.5rem, 3rem + 8vw, 7rem);
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1.1rem;
		padding: 1.3rem 1.8rem;
		background: color-mix(in srgb, var(--ink) 3.5%, var(--surface));
		border-right: 1px solid var(--line);
	}
	figure {
		margin: 0;
	}
	.plate {
		font-size: var(--glyph);
		line-height: 1;
	}
	.plate.other {
		font-size: calc(var(--glyph) * 0.6);
	}
	figcaption {
		margin-top: 0.3rem;
		font-size: var(--text-xs);
		line-height: 1.2;
		text-align: center;
		color: var(--muted);
	}
	.facts {
		display: grid;
		align-content: start;
		gap: 0.7rem;
		padding: 0.7rem 1.6rem 1.3rem;
	}
	.rank {
		margin: 0;
		font-size: var(--text-sm);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.fact {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		text-align: left;
	}
	button.fact {
		cursor: pointer;
		border-radius: 8px;
		margin: -0.25rem -0.5rem;
		padding: 0.25rem 0.5rem;
		width: calc(100% + 1rem);
	}
	button.fact:hover {
		background: color-mix(in srgb, var(--ink) 5%, transparent);
	}
	.readings {
		margin: 0;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.35rem 1rem;
		align-items: baseline;
	}
	.readings div {
		display: contents;
	}
	dt {
		font-size: var(--text-xl);
		color: var(--accent);
	}
	dd {
		margin: 0;
	}
	.type {
		display: inline-block;
		font-size: var(--text-sm);
		padding: 0.1rem 0.7rem;
		border-radius: 1.2rem;
		background: var(--line);
		color: var(--ink);
	}
	.none {
		color: var(--muted);
		font-size: var(--text-sm);
	}
	.type.none {
		background: none;
		padding-left: 0;
	}
	.components {
		list-style: none;
		margin: 0;
		padding: 0.7rem 0 0;
		border-top: 1px solid var(--line);
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.components li {
		display: flex;
	}
	@container (max-width: 34rem) {
		.hero {
			grid-template-columns: minmax(0, 1fr);
		}
		.glyphs {
			border-right: 0;
			border-bottom: 1px solid var(--line);
		}
		.facts {
			padding: 0.7rem 1rem 1rem;
		}
	}
</style>
