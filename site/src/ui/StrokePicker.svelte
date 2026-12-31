<script lang="ts">
	import { strings } from '../lib/i18n.svelte';
	import type { RoleKind } from '../lib/model';
	import Glyph from './Glyph.svelte';

	/**
	 * The strokes a part has in a glyph, picked on the glyph itself. `count` is how many strokes
	 * the glyph has, undefined where there are no outlines to pick from.
	 */
	let {
		glyph,
		lang,
		strokes,
		count,
		kind,
		ontoggle
	}: {
		glyph: string;
		lang: string;
		strokes: number[];
		count: number | undefined;
		kind: RoleKind;
		ontoggle: (stroke: number) => void;
	} = $props();

	const s = $derived(strings());
</script>

{#if count === undefined}
	<div class="square plain" {lang}>{glyph}</div>
	<p class="hint">{s.noOutlines}</p>
{:else}
	<div class="square">
		<Glyph {glyph} {lang} layers={[{ kind, strokes, on: true }]} onstroke={ontoggle} label={s.strokeLabel} />
	</div>
	<p class="hint">{s.strokesChosen(strokes.length, count)}</p>
{/if}

<style>
	.square {
		width: 9rem;
		height: 9rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: color-mix(in srgb, var(--ink) 3.5%, var(--surface));
		font-size: calc(9rem - 2px);
		line-height: 1;
	}
	.plain {
		color: var(--muted);
	}
	.hint {
		font-variant-numeric: tabular-nums;
	}
</style>
