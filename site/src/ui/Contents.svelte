<script lang="ts">
	import { nameOf } from '../lib/diff';
	import type { Draft } from '../lib/draft.svelte';
	import { strings } from '../lib/i18n.svelte';
	import { roleKind } from '../lib/model';
	import { sectionsOf } from '../lib/view';

	/**
	 * The editors of an entry as a list, each part with the sections of its editor. While the
	 * editors are `shown`, the one scrolled to is marked: the last whose top has passed a line,
	 * or the first of those side by side. The line is under the headings and moves down to the
	 * foot of the window towards the end of the page, so that the last editors are reached too.
	 * The one just chosen is marked until the reader scrolls on.
	 */
	let {
		draft,
		shown,
		onjump,
		onhover
	}: {
		draft: Draft;
		shown: boolean;
		onjump: (id: string) => void;
		onhover: (part: number | null) => void;
	} = $props();

	const HEADINGS_END = 180;

	const s = $derived(strings());
	const parts = $derived(
		draft.block.parts.map((part, i) => ({
			id: `part-${i}`,
			part,
			sections: sectionsOf(s).map(([name, title]) => ({ id: `part-${i}-${name}`, title }))
		}))
	);
	const ids = $derived(['readings', 'kind', 'places', ...parts.flatMap((p) => [p.id, ...p.sections.map((x) => x.id)])]);
	let current = $state<string | null>(null);
	let jumping = false;
	let list: HTMLElement;

	function locate() {
		if (!shown) current = null;
		else if (!jumping) {
			const most = document.documentElement.scrollHeight - innerHeight;
			const ending = most > 0 ? Math.max(0, 1 - (most - scrollY) / Math.min(most, innerHeight)) : 0;
			const line = HEADINGS_END + (innerHeight - HEADINGS_END) * ending;
			const top = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
			const passed = ids.filter((id) => top(id) <= line);
			current = passed.find((id) => top(id) === top(passed.at(-1)!)) ?? ids[0]!;
		}
	}
	function choose(id: string) {
		jumping = true;
		current = id;
		onjump(id);
	}
	const release = () => (jumping = false);

	$effect(locate);
	$effect(() => {
		const item = current && list.querySelector('[aria-current]')?.getBoundingClientRect();
		if (!item) return;
		const box = list.getBoundingClientRect();
		if (item.top < box.top) list.scrollTop -= box.top - item.top;
		else if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom;
	});
</script>

<svelte:window onscroll={locate} onresize={locate} onscrollend={release} onwheel={release} ontouchmove={release} />

{#snippet entry(id: string, title: string)}
	<button type="button" aria-current={current === id ? 'location' : undefined} onclick={() => choose(id)}>
		{title}
	</button>
{/snippet}

<nav aria-label={s.toc}>
	<h2>{s.toc}</h2>
	<ul bind:this={list}>
		<li>{@render entry('readings', s.readingsTitle)}</li>
		<li>{@render entry('kind', s.kindTitle)}</li>
		<li>{@render entry('places', s.placesTitle)}</li>
		{#each parts as { id, part, sections }, i (id)}
			<li onpointerenter={() => onhover(i)} onpointerleave={() => onhover(null)}>
				<button
					type="button"
					class={roleKind(part.role)}
					aria-current={current === id ? 'location' : undefined}
					onclick={() => choose(id)}
				>
					<span class="dot" aria-hidden="true"></span>
					<span lang="zh">{nameOf(part)}</span>
					<span class="what">{s.role(part.role)}</span>
				</button>
				<ul class="sections">
					{#each sections as section (section.id)}
						<li>{@render entry(section.id, section.title)}</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>
</nav>

<style>
	nav {
		display: none;
	}
	@media (min-width: 64rem) {
		nav {
			display: flex;
			flex-direction: column;
			position: sticky;
			top: 4.75rem;
			max-height: calc(100vh - 5.75rem);
		}
		nav > ul {
			min-height: 0;
			overflow-y: auto;
		}
		h2 {
			font-family: var(--font-prose);
			font-size: var(--text-xl);
		}
		ul {
			list-style: none;
			margin: 0.875rem 0 0;
			padding: 0;
			display: grid;
			gap: 0.1rem;
		}
		.sections {
			margin: 0.1rem 0 0.3rem 0.75rem;
			padding-left: 0.4rem;
			border-left: 1px solid var(--line);
		}
		button {
			display: flex;
			align-items: baseline;
			gap: 0.4rem;
			width: 100%;
			padding: 0.3rem 0.5rem;
			border: 0;
			border-radius: 6px;
			background: none;
			color: var(--ink);
			font: inherit;
			font-size: var(--text-sm);
			text-align: left;
			cursor: pointer;
		}
		.sections button {
			padding: 0.2rem 0.5rem;
			color: var(--muted);
			font-size: var(--text-xs);
		}
		button:hover {
			background: color-mix(in srgb, var(--ink) 6%, transparent);
		}
		button[aria-current] {
			background: var(--accent-soft);
			color: var(--ink);
			font-weight: 600;
		}
		.dot {
			flex: none;
			width: 0.55rem;
			height: 0.55rem;
			border-radius: 50%;
			background: var(--kind);
		}
		.what {
			color: var(--muted);
			font-size: var(--text-xs);
		}
	}
</style>
