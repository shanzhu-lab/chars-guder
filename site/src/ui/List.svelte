<script lang="ts">
	import type { Index } from '../lib/data';
	import { strings } from '../lib/i18n.svelte';

	/** The entries by frequency rank, narrowed by what is typed: a glyph, a Nr., pinyin or a meaning. */
	let { index, query, href }: { index: Index; query: string; href: (rank: number) => string } = $props();
	const rows = $derived(index.entries);

	const s = $derived(strings());
	const PAGE = 240;
	let shown = $state(PAGE);

	const plain = (text: string) =>
		text
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase();
	const found = $derived.by(() => {
		const q = plain(query.trim());
		if (!q) return rows;
		return rows.filter(
			([rank, char, traditional, pinyin, gloss]) =>
				String(rank) === q ||
				q.includes(char) ||
				(traditional !== null && q.includes(traditional)) ||
				pinyin.some((p) => plain(p) === q || plain(p).startsWith(q)) ||
				(q.length > 2 && gloss !== null && plain(gloss).includes(q))
		);
	});
	$effect(() => {
		void query;
		shown = PAGE;
	});
</script>

<section class="intro">
	<h1>{s.listTitle}</h1>
	<p>{s.listIntro}</p>
	<p class="credit">
		{s.creditProse}
		<a href={index.source}>{index.author}</a>,
		<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
		{s.creditStrokes}
		<a href="https://github.com/shanzhu-lab/chars-makemeahanzi">chars-makemeahanzi</a>,
		<a href="{import.meta.env.BASE_URL}data/strokes/NOTICE.md">Arphic Public License</a>.
		<a href="https://github.com/shanzhu-lab/chars-guder">{s.source}</a>
	</p>
</section>

{#if found.length}
	<ul class="grid">
		{#each found.slice(0, shown) as [rank, char, , pinyin, gloss] (rank)}
			<li>
				<a class="tile" href={href(rank)}>
					<span class="rank">{rank}</span>
					<span class="char" lang="zh-Hans">{char}</span>
					<span class="pinyin">{pinyin.slice(0, 2).join(' · ')}</span>
					<span class="gloss">{gloss ?? ''}</span>
				</a>
			</li>
		{/each}
	</ul>
	{#if found.length > shown}
		<p class="more">
			<button type="button" class="button" onclick={() => (shown += PAGE)}>{s.more(found.length - shown)}</button>
		</p>
	{/if}
{:else}
	<p class="hint">{s.noResults}</p>
{/if}

<style>
	.intro {
		max-width: 44rem;
		margin-bottom: 1.25rem;
	}
	h1 {
		font-family: var(--font-prose);
		font-size: var(--text-2xl);
		margin-bottom: 0.5rem;
	}
	.intro p {
		margin: 0;
		color: var(--muted);
	}
	.intro .credit {
		margin-top: 0.5rem;
		font-size: var(--text-sm);
	}
	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
		gap: 0.6rem;
	}
	.tile {
		position: relative;
		display: grid;
		grid-template-rows: auto auto 1fr;
		justify-items: center;
		gap: 0.1rem;
		height: 9.25rem;
		padding: 0.9rem 0.6rem 0.6rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
		text-decoration: none;
		text-align: center;
	}
	.tile:hover,
	.tile:focus-visible {
		border-color: var(--accent);
	}
	.rank {
		position: absolute;
		top: 0.35rem;
		left: 0.55rem;
		font-size: 0.7rem;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.char {
		font-size: 2.4rem;
		line-height: 1.2;
	}
	.pinyin {
		font-size: 0.9rem;
		color: var(--accent);
	}
	.gloss {
		font-size: 0.78rem;
		line-height: 1.3;
		color: var(--muted);
		overflow: hidden;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
	}
	.more {
		text-align: center;
	}
</style>
