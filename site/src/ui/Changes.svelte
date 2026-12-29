<script lang="ts">
	import type { Draft } from '../lib/draft.svelte';
	import { strings } from '../lib/i18n.svelte';
	import ChangeList from './ChangeList.svelte';

	/** What the reader has changed so far, and the way to discard it all. It scrolls where it is cut short. */
	let { draft }: { draft: Draft } = $props();

	const s = $derived(strings());
</script>

<section class="card">
	<header class="title">
		<h3>{s.changesTitle(draft.changes.length)}</h3>
		{#if draft.changed}
			<button type="button" class="button quiet" onclick={() => draft.reset()}>{s.reset}</button>
		{/if}
	</header>
	<div class="body">
		{#if draft.changes.length}
			<ChangeList changes={draft.changes} />
		{:else}
			<p class="hint">{s.nothingChanged}</p>
		{/if}
	</div>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
	}
	h3 {
		font: inherit;
	}
	.title {
		flex: none;
	}
	.title .button {
		margin: -0.2rem -0.5rem -0.2rem auto;
		font-size: var(--text-sm);
	}
	.body {
		min-height: 0;
		overflow-y: auto;
		padding: 0.8rem 1.2rem 1rem;
	}
</style>
