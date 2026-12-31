<script lang="ts">
	import { tick } from 'svelte';
	import { nameOf } from '../lib/diff';
	import type { Draft } from '../lib/draft.svelte';
	import { strings } from '../lib/i18n.svelte';
	import { placeIn, roleKind, setPlace, type Part } from '../lib/model';
	import { pathsOf } from '../lib/place';
	import { isPlacing, layersOf, platesOf, setStandsIn, standsIn, toggleStroke, type Plate } from '../lib/view';
	import Pill from './Pill.svelte';
	import PlacePicker from './PlacePicker.svelte';
	import StrokePicker from './StrokePicker.svelte';

	/**
	 * The parts of an entry as a whole: which there are, in which order, and what each is of the
	 * glyphs of the entry. One part of the list is chosen, the first if none is said, and its
	 * strokes and its place are picked on each glyph below.
	 */
	let {
		draft,
		chosen = $bindable(),
		onadd,
		onhover
	}: {
		draft: Draft;
		chosen: Part | null;
		onadd: () => void;
		onhover: (part: number | null) => void;
	} = $props();

	const s = $derived(strings());
	const entry = $derived(draft.entry);
	const parts = $derived(draft.block.parts);
	const index = $derived(Math.max(0, chosen ? parts.indexOf(chosen) : 0));
	const part = $derived(parts[index]);
	const plates = $derived(platesOf(entry, draft.block));
	let other = $state('');

	const placeName = (p: Part) =>
		pathsOf(placeIn(p, p.form === 'traditionell' ? 'long' : 'today'))
			.map(s.placeName)
			.join(', ');
	const problemOf = (i: number) => draft.problems.find((p) => p.part === i && isPlacing(p.field));

	async function move(i: number, by: number, button: HTMLElement) {
		chosen = parts[i]!;
		[parts[i], parts[i + by]] = [parts[i + by]!, parts[i]!];
		await tick();
		button.focus();
	}
	function remove(i: number) {
		parts.splice(i, 1);
		onhover(null);
	}
	function addForm(part: Part) {
		const glyph = [...other.trim()][0]!;
		part.in = { ...part.in, [glyph]: part.in?.[glyph] ?? null };
		other = '';
	}
</script>

{#snippet place(plate: Plate, glyph: 'today' | 'long', part: Part, label: string)}
	{const at = $derived(placeIn(part, glyph))}
	<div class="picker">
		<span class="name">{s.fields.at}</span>
		{#if glyph === 'today' && part.form && at === undefined}
			<p class="hint">{s.placeElsewhere(plate.glyph)}</p>
		{:else}
			{#key part}
				<PlacePicker
					glyph={plate.glyph}
					lang={plate.lang}
					layers={layersOf(plate, draft.block, index)}
					kind={roleKind(part.role)}
					{label}
					value={at}
					others={parts.filter((p) => p !== part).map((p) => ({ kind: roleKind(p.role), at: placeIn(p, glyph) }))}
					onchange={(at) => setPlace(part, glyph, at)}
				/>
			{/key}
		{/if}
	</div>
{/snippet}

<section class="card" aria-label={s.placesTitle}>
	<h3 class="title">{s.placesTitle}</h3>
	<div class="body">
		<p class="hint">{s.placesHint}</p>
		<ul>
			{#each parts as p, i (p)}
				{const problem = $derived(problemOf(i))}
				<li
					class={[roleKind(p.role), i === index && 'on']}
					onpointerenter={() => onhover(i)}
					onpointerleave={() => onhover(null)}
				>
					<button type="button" class="choose" aria-pressed={i === index} onclick={() => (chosen = p)}>
						<Pill part={p} />
						<span class="hint">{placeName(p) || s.placeNone}</span>
					</button>
					<span class="tools">
						<button
							type="button"
							class="button quiet"
							title={s.moveUp}
							aria-label={s.moveUp}
							disabled={i === 0}
							onclick={(e) => move(i, -1, e.currentTarget)}
						>
							↑
						</button>
						<button
							type="button"
							class="button quiet"
							title={s.moveDown}
							aria-label={s.moveDown}
							disabled={i === parts.length - 1}
							onclick={(e) => move(i, 1, e.currentTarget)}
						>
							↓
						</button>
						<button type="button" class="button quiet" title={s.removePart} onclick={() => remove(i)}>
							{s.remove}
						</button>
					</span>
					{#if problem}<p class="problem">{s.problem(problem)}</p>{/if}
				</li>
			{/each}
		</ul>
		<button type="button" class="button" onclick={onadd}>＋ {s.addPart}</button>

		{#if part}
			<div class="plates" role="group" onpointerenter={() => onhover(index)} onpointerleave={() => onhover(null)}>
				{#each plates as plate (plate.is + plate.glyph)}
					{const label = $derived(`${nameOf(part)} ${s.inside} ${plate.glyph}`)}
					{const stands = $derived(standsIn(plate, part))}
					<div class="plate">
						<h4>
							{label}
							{#if plate.is !== 'today'}
								<span class="hint">{plate.is === 'long' ? s.longForm : s.otherForm}</span>
							{/if}
						</h4>
						{#if stands !== null}
							<label class="check">
								<input
									type="checkbox"
									checked={stands}
									onchange={(e) => setStandsIn(plate, part, e.currentTarget.checked)}
								/>
								{plate.is === 'long' ? s.inLong(plate.glyph) : s.inForm(plate.glyph)}
							</label>
						{/if}
						{#if stands !== false}
							<div class="pickers">
								<div class="picker">
									<span class="name">
										{plate.is === 'today' && part.form ? s.strokesStill(plate.glyph) : s.fields.strokes}
									</span>
									<StrokePicker
										glyph={plate.glyph}
										lang={plate.lang}
										strokes={plate.strokes(part)}
										count={entry.counts[plate.glyph]}
										kind={roleKind(part.role)}
										ontoggle={(k) => toggleStroke(plate, part, k)}
									/>
								</div>
								{#if plate.is !== 'other'}
									{@render place(plate, plate.is, part, label)}
								{/if}
							</div>
						{/if}
					</div>
				{/each}
			</div>

			<details>
				<summary>{s.fields.in}</summary>
				<form
					onsubmit={(e) => {
						e.preventDefault();
						addForm(part);
					}}
				>
					<input class="field" lang="zh-Hant" bind:value={other} aria-label={s.fields.in} autocomplete="off" />
					<button type="submit" class="button" disabled={!other.trim()}>{s.addOther}</button>
				</form>
				<p class="hint">{s.help.in}</p>
			</details>
		{/if}
	</div>
</section>

<style>
	.body {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
		padding: 0.9rem 1.2rem 1.2rem;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		width: 100%;
		border: 1px solid var(--line);
		border-radius: 8px;
		overflow: clip;
	}
	ul:empty {
		display: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		border-left: 4px solid transparent;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	li:hover {
		background: color-mix(in srgb, var(--ink) 4%, transparent);
	}
	li.on {
		border-left-color: var(--kind);
		background: color-mix(in srgb, var(--kind) 10%, transparent);
	}
	.choose {
		flex: 1 1 14rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 0.8rem;
		padding: 0.45rem 0.7rem;
		border: 0;
		background: none;
		text-align: left;
		cursor: pointer;
	}
	.tools {
		display: flex;
		align-items: center;
		padding-right: 0.4rem;
	}
	.plates {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 30rem), 1fr));
		gap: 1.25rem 2rem;
		width: 100%;
	}
	.plate {
		display: grid;
		align-content: start;
		gap: 0.5rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--line);
	}
	h4 {
		margin: 0;
	}
	h4 .hint {
		margin-left: 0.4rem;
		font-weight: 400;
	}
	.pickers {
		display: grid;
		grid-template-columns: 9rem minmax(0, 1fr);
		gap: 1.5rem;
	}
	.picker {
		display: grid;
		align-content: start;
		gap: 0.35rem;
	}
	.name {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.check {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		font-size: var(--text-sm);
	}
	details {
		width: 100%;
		padding-top: 0.9rem;
		border-top: 1px solid var(--line);
	}
	summary {
		cursor: pointer;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	form {
		display: flex;
		gap: 0.5rem;
		padding: 0.6rem 0 0.35rem;
	}
	.field {
		width: 5rem;
		text-align: center;
	}
	.problem {
		flex: 1 0 100%;
		padding: 0 0.7rem 0.45rem;
	}
</style>
