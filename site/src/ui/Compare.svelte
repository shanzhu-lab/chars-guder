<script lang="ts">
	import { tick } from 'svelte';
	import { loadGlyph } from '../lib/data';
	import { changes } from '../lib/diff';
	import { strings } from '../lib/i18n.svelte';
	import { patched, type Block, type Entry, type Patched } from '../lib/model';
	import type { Correction } from '../lib/submit';
	import { platesOf } from '../lib/view';
	import ChangeList from './ChangeList.svelte';
	import Hero from './Hero.svelte';

	/**
	 * A correction beside the entry as it is: the head of the entry before and after, the
	 * prose with its patches, and every change by its field. A workflow takes its picture
	 * for the pull request, for which `render` leaves out everything to click.
	 */
	let {
		entry,
		correction,
		render,
		onedit
	}: {
		entry: Entry;
		correction: Correction;
		render: boolean;
		onedit: () => void;
	} = $props();

	const s = $derived(strings());
	const list = $derived(changes(entry.block, correction.block));
	const stale = $derived(correction.base !== entry.base);

	$effect(() => {
		const glyphs = [entry.block, correction.block].flatMap((b) => platesOf(entry, b).map((p) => p.glyph));
		Promise.all(glyphs.map(loadGlyph))
			.then(() => tick())
			.then(() =>
				requestAnimationFrame(() => (document.body.dataset.ready = String(document.documentElement.scrollHeight)))
			);
	});
</script>

{#snippet side(title: string, block: Block, prose: Patched)}
	<div class="side">
		<h2 class="label">{title}</h2>
		<div class="card">
			<Hero {entry} {block} />
			<p class="prose" lang="de">
				{#each prose.marks as m, n (n)}{prose.text.slice(n ? prose.marks[n - 1]!.end : 0, m.start)}<mark
						title={s.printedAs(m.printed)}
					>
						{prose.text.slice(m.start, m.end)}
					</mark>{/each}{prose.text.slice(prose.marks.at(-1)?.end ?? 0)}
			</p>
		</div>
	</div>
{/snippet}

<article class="compare">
	<h1>{s.correctionOf(entry.rank)} <span lang="zh-Hans">{entry.char}</span></h1>
	{#if stale}<p class="stale">{s.stale}</p>{/if}

	<div class="sides">
		{@render side(s.before, entry.block, patched(entry.printed, entry.block.patch))}
		{@render side(s.after, correction.block, patched(entry.printed, correction.block.patch))}
	</div>

	<section class="card list">
		<h2 class="label">{s.changesTitle(list.length)}</h2>
		{#if list.length}<ChangeList changes={list} />{:else}<p class="hint">{s.nothingChanged}</p>{/if}
	</section>

	{#if !render}
		<p><button type="button" class="button primary" onclick={onedit}>{s.editFurther}</button></p>
	{/if}
</article>

<style>
	.compare {
		display: grid;
		gap: 1rem;
	}
	h1 {
		font-size: var(--text-xl);
		font-weight: 600;
	}
	h1 [lang] {
		font-size: 1.4em;
		font-weight: 400;
	}
	.stale {
		margin: 0;
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--accent);
		border-radius: 8px;
		background: var(--accent-soft);
	}
	.sides {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
		gap: 1rem;
		align-items: start;
	}
	.side {
		display: grid;
		gap: 0.4rem;
	}
	.side .card {
		overflow: clip;
	}
	.prose {
		margin: 0;
		padding: 0.9rem 1.2rem 1.1rem;
		border-top: 1px solid var(--line);
		font-family: var(--font-prose);
		line-height: 1.6;
	}
	mark {
		background: color-mix(in srgb, var(--comp) 30%, transparent);
		color: inherit;
		border-radius: 3px;
	}
	.list {
		padding: 1rem 1.2rem 1.2rem;
		display: grid;
		gap: 0.8rem;
	}
</style>
