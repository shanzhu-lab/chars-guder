<script lang="ts">
	import { strings } from '../lib/i18n.svelte';
	import type { RoleKind } from '../lib/model';
	import { OPERATORS, pathOf, pathsOf, places, shapeOf, steps } from '../lib/place';
	import type { Layer } from '../lib/view';
	import Glyph from './Glyph.svelte';

	/**
	 * Where a part sits in a glyph, picked on a drawing of the glyph's square. The square shows
	 * the places the entry's parts already divide it into, those of the `others` in their colors.
	 * A place is chosen by clicking it, and divided further, or in another way, with the buttons
	 * beside it.
	 */
	let {
		value,
		onchange,
		glyph,
		lang,
		layers,
		others,
		kind,
		label
	}: {
		value: string | undefined;
		onchange: (at: string | undefined) => void;
		glyph: string;
		lang: string;
		layers: Layer[];
		others: { kind: RoleKind; at: string | undefined }[];
		kind: RoleKind;
		label: string;
	} = $props();

	const s = $derived(strings());
	const chosen = $derived(pathsOf(value));
	const taken = $derived(new Map(others.flatMap((o) => pathsOf(o.at).map((path) => [path, o.kind]))));
	const offered = $derived(places([...taken.keys(), ...chosen]).filter((p) => p !== ''));
	let dividing = $state<string | null>(null);

	const set = (paths: string[]) => onchange(paths.length ? [...new Set(paths)].join(' ') : undefined);
	const toggle = (path: string) => set(chosen.includes(path) ? chosen.filter((p) => p !== path) : [...chosen, path]);
	const swap = (path: string, to: string) => set(chosen.map((p) => (p === path ? to : p)));
	const wider = (path: string) => pathOf(steps(path).slice(0, -1));

	function divide(op: string) {
		const at = dividing ?? '';
		dividing = null;
		if (chosen.includes(at)) swap(at, at + op + '0');
		else set([...chosen, at + op + '0']);
	}
</script>

<div class={['picker', kind]}>
	<div class="square">
		<span class="behind"><Glyph {glyph} {lang} {layers} /></span>
		<svg viewBox="0 0 100 100" role="group" aria-label={label}>
			{#each offered as path (path)}
				<path
					d={shapeOf(path, 100)}
					fill-rule="evenodd"
					class={['place', chosen.includes(path) ? 'on' : taken.has(path) && ['taken', taken.get(path)]]}
					role="button"
					tabindex="0"
					aria-label={s.placeName(path)}
					aria-pressed={chosen.includes(path)}
					onclick={() => toggle(path)}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							toggle(path);
						}
					}}
				>
					<title>{s.placeName(path)}</title>
				</path>
			{/each}
			{#if chosen.includes('')}<rect class="place on whole" width="100" height="100" />{/if}
		</svg>
	</div>

	<div class="side">
		{#if chosen.length}
			<ul class="chosen">
				{#each chosen as path (path)}
					<li>
						<span class="name">{s.placeName(path)}</span>
						{#if path !== ''}
							<button type="button" class="button quiet" onclick={() => swap(path, wider(path))}>{s.placeWider}</button>
						{/if}
						<button type="button" class="button quiet" onclick={() => (dividing = path)}>{s.placeDivide}</button>
						<button type="button" class="button quiet" aria-label={s.remove} onclick={() => toggle(path)}>✕</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="hint">{offered.length ? s.placeHint : s.placeEmpty}</p>
		{/if}
		<div class="actions">
			<button type="button" class="button" onclick={() => (dividing = '')}>{s.placeNew}</button>
			{#if !chosen.includes('')}
				<button type="button" class="button" onclick={() => set([''])}>{s.placeWhole}</button>
			{/if}
		</div>
		{#if dividing !== null}
			<div class="palette">
				<p class="hint">{s.placeHow(s.placeName(dividing))}</p>
				<div class="ops">
					{#each Object.entries(OPERATORS) as [op, rects] (op)}
						<button
							type="button"
							class="op"
							title={s.operator(op)}
							aria-label={s.operator(op)}
							onclick={() => divide(op)}
						>
							{#if rects.some((r) => r[2] < 1 || r[3] < 1)}
								<svg viewBox="-2 -2 104 104" aria-hidden="true">
									{#each rects, index (index)}
										<path d={shapeOf(op + index, 100)} fill-rule="evenodd" class={index === 0 ? 'first' : 'second'} />
									{/each}
								</svg>
							{:else}
								<span class="sign" aria-hidden="true">{op}</span>
							{/if}
						</button>
					{/each}
				</div>
				<button type="button" class="button quiet" onclick={() => (dividing = null)}>{s.cancel}</button>
			</div>
		{/if}
	</div>
</div>

<style>
	.picker {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: flex-start;
	}
	.square {
		position: relative;
		width: 9rem;
		height: 9rem;
		flex: none;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: color-mix(in srgb, var(--ink) 3.5%, var(--surface));
	}
	.behind {
		position: absolute;
		inset: 0;
		font-size: 9rem;
		line-height: 1;
		opacity: 0.55;
		pointer-events: none;
	}
	.square > svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.place {
		fill: transparent;
		stroke: color-mix(in srgb, var(--muted) 70%, transparent);
		stroke-width: 0.8;
		stroke-dasharray: 3 2;
		cursor: pointer;
	}
	.place.taken {
		fill: color-mix(in srgb, var(--kind) 10%, transparent);
	}
	.place:hover,
	.place:focus-visible {
		fill: color-mix(in srgb, var(--kind) 18%, transparent);
		outline: none;
	}
	.place.on {
		fill: color-mix(in srgb, var(--kind) 38%, transparent);
		stroke: var(--kind);
		stroke-dasharray: none;
		stroke-width: 1.4;
	}
	.whole {
		pointer-events: none;
	}
	.side {
		flex: 1 1 11rem;
		display: grid;
		gap: 0.6rem;
	}
	.chosen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.25rem;
	}
	.chosen li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.2rem;
	}
	.name {
		flex: 1 0 100%;
	}
	.chosen .button {
		margin-left: -0.5rem;
		margin-right: 0.5rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.palette {
		display: grid;
		gap: 0.5rem;
		justify-items: start;
		padding: 0.7rem;
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.ops {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.op {
		width: 2.6rem;
		height: 2.6rem;
		padding: 0.3rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--surface);
		cursor: pointer;
	}
	.sign {
		font-family: var(--font-hanzi);
		font-size: 1.4rem;
		line-height: 1;
		color: var(--ink);
	}
	.op:hover {
		border-color: var(--accent);
	}
	.op svg {
		width: 100%;
		height: 100%;
	}
	.op path {
		stroke: var(--ink);
		stroke-width: 5;
	}
	.op .first {
		fill: color-mix(in srgb, var(--ink) 30%, transparent);
	}
	.op .second {
		fill: var(--surface);
	}
</style>
