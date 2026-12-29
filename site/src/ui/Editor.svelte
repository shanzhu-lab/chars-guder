<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { Draft } from '../lib/draft.svelte';
	import { strings } from '../lib/i18n.svelte';
	import type { Problem } from '../lib/check';
	import type { Block, Entry, Part } from '../lib/model';
	import { isPlacing, type Lit } from '../lib/view';
	import Changes from './Changes.svelte';
	import Contents from './Contents.svelte';
	import FactsEditor from './FactsEditor.svelte';
	import Hero from './Hero.svelte';
	import PartEditor from './PartEditor.svelte';
	import PlacesEditor from './PlacesEditor.svelte';
	import ProseEditor from './ProseEditor.svelte';
	import Send from './Send.svelte';

	/**
	 * One entry to correct: its card with Guder's prose, and beside it, where the window is
	 * wide, the editors in the order of the card: the readings, the type, the parts as a whole
	 * and every part.
	 * A list of the editors is beside them, and to choose one there or on the card goes to it.
	 * The changes are listed under the card, down to the button at the foot of the window. It
	 * puts the ways to send them in the place of the editors, which stay as they were left.
	 * What the pointer is on in an editor is marked on the card.
	 */
	let { entry, from }: { entry: Entry; from?: Block } = $props();

	const s = $derived(strings());
	const draft = untrack(() => new Draft(entry, from));
	let hovered = $state<number | null>(null);
	let lit = $state<Lit>(null);
	let marking = $state.raw<{ part: Part; how: 'set' | 'add' } | null>(null);
	let placing = $state.raw<Part | null>(null);
	let sending = $state(false);
	const marked = $derived(marking ? draft.block.parts.indexOf(marking.part) : -1);
	const shown = $derived(hovered ?? (marked < 0 ? null : marked));

	$effect(() => {
		draft.save();
	});
	$effect(() => {
		if (!draft.changed) sending = false;
	});

	async function reveal(id: string, block: ScrollLogicalPosition = 'nearest') {
		await tick();
		const target = document.getElementById(id);
		if (target instanceof HTMLDetailsElement) target.open = true;
		target?.scrollIntoView({ behavior: 'smooth', block });
	}
	function jump(id: string) {
		sending = false;
		reveal(id, 'start');
	}
	function send() {
		marking = null;
		sending = true;
		reveal('send', 'start');
	}
	function addPart() {
		sending = false;
		draft.block.parts.push({ char: '', role: 'K' });
		placing = draft.block.parts.at(-1)!;
		reveal(`part-${draft.block.parts.length - 1}`, 'start');
	}
	function settle({ part, field }: Problem) {
		if (part === null) jump('readings');
		else if (isPlacing(field)) {
			placing = draft.block.parts[part]!;
			jump('places');
		} else jump(`part-${part}`);
	}
	function mark(part: Part, how: 'set' | 'add' | null) {
		marking = how && { part, how };
		if (how) reveal('prose');
	}
</script>

<article>
	<div class="side">
		<h2>{s.colEntry}</h2>
		<div class="entry card">
			<Hero
				{entry}
				block={draft.block}
				selected={shown}
				{lit}
				onselect={(part) => jump(`part-${part}`)}
				onfact={jump}
				onhover={(part) => (hovered = part)}
			/>
			<div id="prose">
				<ProseEditor
					{draft}
					selected={marked < 0 ? null : marked}
					{hovered}
					lit={lit === 'evidence'}
					marking={marking?.how ?? null}
					onmarked={() => (marking = null)}
				/>
			</div>
		</div>
		<div class="changes"><Changes {draft} /></div>
		<div class="actions">
			{#if sending}
				<button type="button" class="button" onclick={() => (sending = false)}>{s.editFurther}</button>
			{:else}
				<button type="button" class="button primary" disabled={!draft.changed} onclick={send}>
					{s.send}
				</button>
			{/if}
		</div>
	</div>

	{#if sending}
		<div class="work" id="send">
			<h2 class="fixed">{s.sendTitle}</h2>
			<Send {draft} onproblem={settle} />
		</div>
	{/if}
	<div class="work" hidden={sending}>
		<h2 class="fixed">{s.colEdit}</h2>
		<FactsEditor {draft} onlit={(what) => (lit = what)} />

		<div id="places" class="part">
			<PlacesEditor {draft} bind:chosen={placing} onadd={addPart} onhover={(part) => (hovered = part)} />
		</div>
		{#each draft.block.parts as part, i (part)}
			<div
				id="part-{i}"
				class="part"
				role="group"
				onpointerenter={() => (hovered = i)}
				onpointerleave={() => (hovered = null)}
			>
				<PartEditor
					{draft}
					index={i}
					marking={marked === i ? marking!.how : null}
					onmark={(how) => mark(part, how)}
					onlit={(what) => (lit = what)}
				/>
			</div>
		{/each}
	</div>

	<Contents {draft} shown={!sending} onjump={jump} onhover={(part) => (hovered = part)} />
</article>

<style>
	article {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
		width: 100%;
		max-width: 52rem;
		margin: 0 auto;
	}
	.side {
		display: contents;
	}
	.changes,
	.actions {
		order: 1;
	}
	.actions {
		position: sticky;
		bottom: 0;
		z-index: 5;
		margin-bottom: -1rem;
		padding: 0.6rem 0 calc(0.6rem + env(safe-area-inset-bottom));
		background: var(--bg);
	}
	.actions button {
		width: 100%;
		padding-inline: 0.5rem;
		justify-content: center;
	}
	.work {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
		min-width: 0;
	}
	.work[hidden] {
		display: none;
	}
	h2 {
		margin: 0;
		font-family: var(--font-prose);
		font-size: var(--text-xl);
	}
	.entry {
		overflow: clip;
	}
	.part,
	#prose,
	#send {
		scroll-margin-top: 4rem;
	}
	@media (min-width: 56rem) {
		article {
			max-width: none;
			display: grid;
			grid-template-columns: minmax(22rem, 1fr) minmax(0, 1fr);
			align-items: start;
			gap: 1rem;
		}
		.side {
			display: flex;
			flex-direction: column;
			gap: 0.875rem;
			min-width: 0;
			position: sticky;
			top: 4.75rem;
			height: calc(100vh - 5.75rem);
		}
		.entry {
			min-height: 0;
			overflow-y: auto;
		}
		.changes {
			flex: 1 1 auto;
			min-height: 8rem;
			display: grid;
			grid-template-rows: minmax(0, 1fr);
		}
		.actions {
			position: static;
			margin: 0;
			padding: 0;
		}
		.fixed {
			position: sticky;
			top: 3.6rem;
			z-index: 5;
			margin-top: -1.15rem;
			padding: 1.15rem 0 0.6rem;
			margin-bottom: -0.6rem;
			background: var(--bg);
		}
	}
	@media (min-width: 64rem) {
		article {
			grid-template-columns: minmax(22rem, 1fr) minmax(0, 1fr) 14rem;
		}
	}
</style>
