<script lang="ts">
	import type { Draft } from '../lib/draft.svelte';
	import { strings } from '../lib/i18n.svelte';
	import { attribute, patchFor, pieces, roleKind } from '../lib/model';

	/**
	 * Guder's prose as patched. A span the reader selects is set right as a slip of his, or
	 * taken as the words that speak of the selected part. The evidence of the hovered part,
	 * or else of the selected one, is marked in it. The corrections already made are
	 * marked, and listed below with what he printed.
	 */
	let {
		draft,
		selected,
		hovered = null,
		lit = false,
		marking,
		onmarked
	}: {
		draft: Draft;
		selected: number | null;
		hovered?: number | null;
		lit?: boolean;
		marking: 'set' | 'add' | null;
		onmarked: () => void;
	} = $props();

	const s = $derived(strings());
	const text = $derived(draft.prose.text);
	const part = $derived(selected === null ? null : (draft.block.parts[selected] ?? null));
	const shown = $derived(hovered === null ? part : (draft.block.parts[hovered] ?? null));

	interface Run {
		at: number;
		text: string;
		fixed: string | null;
		quoted: boolean;
		picked: boolean;
	}
	let span = $state<{ start: number; end: number } | null>(null);
	let fixing = $state<string | null>(null);
	let prose = $state<HTMLElement>();
	const words = $derived(span ? text.slice(span.start, span.end) : '');

	const runs = $derived.by(() => {
		const fixed = new Array<string | null>(text.length).fill(null);
		for (const m of draft.prose.marks) fixed.fill(m.printed, m.start, m.end);
		const quoted = new Array<boolean>(text.length).fill(false);
		for (const q of pieces(shown?.evidence)) {
			const at = text.indexOf(q);
			if (at >= 0) quoted.fill(true, at, at + q.length);
		}
		const picked = (i: number) => !!span && i >= span.start && i < span.end;
		const out: Run[] = [];
		for (let i = 0; i < text.length; i++) {
			const last = out.at(-1);
			if (last && last.fixed === fixed[i] && last.quoted === quoted[i] && last.picked === picked(i))
				last.text += text[i];
			else out.push({ at: i, text: text[i]!, fixed: fixed[i]!, quoted: quoted[i]!, picked: picked(i) });
		}
		return out;
	});

	function offsetOf(node: Node, offset: number): number | null {
		const el = node instanceof Element ? node : node.parentElement;
		const run = el?.closest<HTMLElement>('[data-at]');
		if (!run || !prose?.contains(run)) return null;
		return Number(run.dataset.at) + (node instanceof Element ? 0 : offset);
	}

	function onselect() {
		const sel = getSelection();
		if (!sel || sel.isCollapsed || !sel.rangeCount) return;
		const range = sel.getRangeAt(0);
		const a = offsetOf(range.startContainer, range.startOffset);
		const z = offsetOf(range.endContainer, range.endOffset);
		if (a === null || z === null || z <= a) return;
		let start = a;
		let end = z;
		while (start < end && text[start] === ' ') start++;
		while (end > start && text[end - 1] === ' ') end--;
		if (end <= start) return;
		sel.removeAllRanges();
		if (marking && part) {
			quote(start, end, marking === 'add');
			return;
		}
		span = { start, end };
		fixing = null;
	}

	function quote(start: number, end: number, add: boolean) {
		if (!part) return;
		const words = text.slice(start, end);
		part.evidence = add && part.evidence ? `${part.evidence} … ${words}` : words;
		attribute(part, text);
		span = null;
		onmarked();
	}

	function fix() {
		if (!span || fixing === null || fixing === text.slice(span.start, span.end)) return;
		const [wrong, right] = patchFor(text, span.start, span.end, fixing);
		for (const p of draft.block.parts) {
			if (p.evidence?.includes(wrong)) p.evidence = p.evidence.replaceAll(wrong, right);
		}
		draft.block.patch = [...(draft.block.patch ?? []), [wrong, right]];
		span = null;
		fixing = null;
	}

	function unfix(n: number) {
		const [wrong, right] = draft.block.patch![n]!;
		for (const p of draft.block.parts) {
			if (right && p.evidence?.includes(right)) p.evidence = p.evidence.replaceAll(right, wrong);
		}
		draft.block.patch = draft.block.patch!.filter((_, i) => i !== n);
	}
</script>

<svelte:document onmouseup={onselect} ontouchend={onselect} onkeyup={onselect} />

<section class="etymography" aria-label={s.proseTitle}>
	<p class="hint">{marking && part ? s.markNow : s.proseHint}</p>
	<p class={['prose', shown && roleKind(shown.role), marking && 'marking', lit && 'lit']} lang="de" bind:this={prose}>
		{#each runs as run (run.at)}<span
				data-at={run.at}
				class={[run.fixed !== null && 'fixed', run.quoted && 'quoted', run.picked && 'picked']}
				title={run.fixed !== null ? s.printedAs(run.fixed) : undefined}
			>
				{run.text}
			</span>{/each}
	</p>

	{#if span}
		<div class="bar">
			<span class="words">„{words}“</span>
			{#if fixing === null}
				<button type="button" class="button" onclick={() => (fixing = words)}>{s.fixSlip}</button>
				{#if part}
					<button type="button" class="button" onclick={() => quote(span!.start, span!.end, false)}>
						{s.useAsEvidence}
					</button>
					{#if part.evidence}
						<button type="button" class="button" onclick={() => quote(span!.start, span!.end, true)}>
							{s.addEvidence}
						</button>
					{/if}
				{/if}
				<button type="button" class="button quiet" onclick={() => (span = null)}>{s.cancel}</button>
			{:else}
				<label class="fix">
					<span>{s.fixTo}</span>
					<!-- svelte-ignore a11y_autofocus -->
					<input class="field" bind:value={fixing} autofocus onkeydown={(e) => e.key === 'Enter' && fix()} />
				</label>
				<button type="button" class="button primary" onclick={fix} disabled={fixing === words}>{s.apply}</button>
				<button type="button" class="button quiet" onclick={() => ((span = null), (fixing = null))}>{s.cancel}</button>
				<span class="hint">{s.fixHint}</span>
			{/if}
		</div>
	{/if}

	{#if draft.block.patch?.length}
		<div class="patches">
			<h3 class="label">{s.patches}</h3>
			<ul>
				{#each draft.block.patch as [wrong, right], n (n)}
					<li class={[draft.prose.failed.includes(n) && 'failed']}>
						<del>{wrong}</del><span class="arrow">→</span><ins>{right}</ins>
						<button type="button" class="button quiet" aria-label={s.remove} title={s.remove} onclick={() => unfix(n)}>
							✕
						</button>
						{#if draft.prose.failed.includes(n)}<span class="problem">{s.patchFailed}</span>{/if}
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</section>

<style>
	.etymography {
		padding: 1rem 1.6rem 1.3rem;
		border-top: 1px solid var(--line);
		display: grid;
		gap: 0.6rem;
	}
	.prose {
		margin: 0;
		font-family: var(--font-prose);
		font-size: var(--text-lg);
		line-height: 1.7;
		white-space: pre-wrap;
		cursor: text;
	}
	.prose.marking {
		outline: 2px dashed var(--kind);
		outline-offset: 0.4rem;
		border-radius: 4px;
	}
	.fixed {
		text-decoration: underline dotted var(--muted);
		text-underline-offset: 0.25em;
	}
	.quoted {
		background: var(--kind-soft);
		box-shadow: 0 0.12em 0 var(--kind);
	}
	.lit .quoted {
		background: color-mix(in srgb, var(--kind) 35%, transparent);
	}
	.picked {
		background: color-mix(in srgb, var(--accent) 30%, transparent);
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: color-mix(in srgb, var(--ink) 3.5%, var(--surface));
	}
	.words {
		font-family: var(--font-prose);
		max-width: 100%;
		overflow-wrap: anywhere;
	}
	.fix {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex: 1 1 14rem;
	}
	.fix span {
		white-space: nowrap;
	}
	.patches ul {
		list-style: none;
		margin: 0.3rem 0 0;
		padding: 0;
		font-family: var(--font-prose);
	}
	.patches li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
	}
	del {
		color: var(--muted);
	}
	ins {
		text-decoration: none;
		font-weight: 600;
	}
	.arrow {
		color: var(--muted);
	}
	.problem {
		font-family: var(--font-ui);
	}
	@media (max-width: 40rem) {
		.etymography {
			padding: 0.9rem 1rem 1rem;
		}
	}
</style>
