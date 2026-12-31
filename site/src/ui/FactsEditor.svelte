<script lang="ts">
	import type { Draft } from '../lib/draft.svelte';
	import type { Lit } from '../lib/view';
	import { strings } from '../lib/i18n.svelte';
	import { types, type Kind } from '../lib/model';
	import TypeList from './TypeList.svelte';

	/**
	 * What an entry says beside its parts: the gloss of each reading, the readings Guder gives
	 * later in his prose, the type of the glyph, what a pictogram shows and the word a
	 * borrowed glyph first wrote.
	 */
	let { draft, onlit }: { draft: Draft; onlit: (what: Lit) => void } = $props();

	const s = $derived(strings());
	const entry = $derived(draft.entry);
	const block = $derived(draft.block);
	const problemAt = (field: string) => draft.problems.find((p) => p.part === null && p.field === field);

	const ofLong = $derived(typeof block.kind === 'object');
	const main = $derived(typeof block.kind === 'object' ? block.kind.long : (block.kind ?? ''));
	const short = $derived(typeof block.kind === 'object' ? (block.kind.short ?? '') : '');
	const chosen = $derived(types(main).filter((type) => !!type) as string[]);
	const loan = $derived(block.loan);
	const pictured = $derived(chosen.includes('象形'));

	function setKind(chosen: string[], long: boolean, ofShort: string) {
		const joined = chosen.join('+');
		const kind: Kind | undefined = !joined
			? undefined
			: long
				? ofShort
					? { long: joined, short: ofShort }
					: { long: joined }
				: joined;
		if (kind) block.kind = kind;
		else delete block.kind;
	}
	function setGloss(pinyin: string, gloss: string) {
		const rest = Object.fromEntries(Object.entries(block.glosses ?? {}).filter(([py]) => py !== pinyin));
		const all = gloss ? { ...rest, [pinyin]: gloss } : rest;
		if (Object.keys(all).length) block.glosses = all;
		else delete block.glosses;
	}
	function setLater(n: number, at: 0 | 1, value: string) {
		block.readings![n]![at] = value;
	}
	function dropLater(n: number) {
		const rest = block.readings!.filter((_, i) => i !== n);
		if (rest.length) block.readings = rest;
		else delete block.readings;
	}
</script>

{#snippet warn(field: string)}
	{#if problemAt(field)}<p class="problem">{s.problem(problemAt(field)!)}</p>{/if}
{/snippet}

<section class="facts" aria-label={s.factsTitle}>
	<div
		class="card"
		id="readings"
		onpointerenter={() => onlit('readings')}
		onpointerleave={() => onlit(null)}
		role="group"
	>
		<h3 class="title">{s.readingsTitle}</h3>
		<div class="body">
			<p class="hint">{s.readingsHint}</p>
			{#each entry.readings as r (r.pinyin)}
				<label class="reading">
					<span class="pinyin">{r.pinyin}</span>
					<input
						class="field"
						value={block.glosses?.[r.pinyin] ?? ''}
						placeholder={r.gloss ?? s.noGloss}
						oninput={(e) => setGloss(r.pinyin, e.currentTarget.value)}
					/>
				</label>
			{/each}
			{@render warn('glosses')}

			<h4 class="label">{s.laterTitle}</h4>
			<p class="hint">{s.laterHint}</p>
			{#each block.readings ?? [] as [pinyin, gloss], n (n)}
				<div class="reading">
					<input
						class="field pinyin"
						value={pinyin}
						aria-label={s.pinyin}
						oninput={(e) => setLater(n, 0, e.currentTarget.value)}
					/>
					<input
						class="field"
						value={gloss}
						aria-label={s.gloss}
						oninput={(e) => setLater(n, 1, e.currentTarget.value)}
					/>
					<button type="button" class="button quiet" onclick={() => dropLater(n)}>{s.remove}</button>
				</div>
			{/each}
			<button type="button" class="button" onclick={() => (block.readings = [...(block.readings ?? []), ['', '']])}>
				{s.addReading}
			</button>
			{@render warn('readings')}
		</div>
	</div>

	<div class="card" id="kind" onpointerenter={() => onlit('kind')} onpointerleave={() => onlit(null)} role="group">
		<h3 class="title">{s.kindTitle}</h3>
		<div class="body">
			<p class="hint">{s.kindHint}</p>
			<TypeList label={s.kindTitle} {chosen} most={2} onchange={(types) => setKind(types, ofLong, short)} />
			{#if chosen.length && entry.traditional}
				<label class="check">
					<input type="checkbox" checked={ofLong} onchange={(e) => setKind(chosen, e.currentTarget.checked, '')} />
					{s.kindOfLong(entry.traditional)}
				</label>
				{#if ofLong}
					<div class="row">
						<span>{s.kindOfShort(entry.char)}</span>
						<TypeList
							label={s.kindOfShort(entry.char)}
							chosen={short ? [short] : []}
							most={1}
							onchange={([type]) => setKind(chosen, true, type ?? '')}
						/>
					</div>
				{/if}
			{/if}
			{@render warn('kind')}

			{#if pictured || block.picture}
				<h4 class="label">{s.pictureTitle}</h4>
				<label class="row">
					<span>{s.pictureMeaning}</span>
					<input
						class="field"
						value={block.picture?.meaning ?? ''}
						oninput={(e) => {
							if (e.currentTarget.value) block.picture = { ...block.picture, meaning: e.currentTarget.value };
							else delete block.picture;
						}}
					/>
				</label>
				{#if block.picture}
					<label class="check">
						<input
							type="checkbox"
							checked={block.picture.certain === false}
							onchange={(e) =>
								(block.picture = e.currentTarget.checked
									? { certain: false, meaning: block.picture!.meaning }
									: { meaning: block.picture!.meaning })}
						/>
						{s.hedged}
					</label>
				{/if}
			{/if}

			<h4 class="label">{s.loanTitle}</h4>
			<label class="check">
				<input
					type="checkbox"
					checked={!!block.loan}
					onchange={(e) => {
						if (e.currentTarget.checked) block.loan = { phonetic: true };
						else delete block.loan;
					}}
				/>
				{s.loanIs}
			</label>
			{#if loan}
				<label class="check">
					<input
						type="checkbox"
						checked={loan.phonetic}
						onchange={(e) => (block.loan!.phonetic = e.currentTarget.checked)}
					/>
					{s.loanPhonetic}
				</label>
				<label class="check">
					<input
						type="checkbox"
						checked={loan.certain === false}
						onchange={(e) => {
							if (e.currentTarget.checked) block.loan!.certain = false;
							else delete block.loan!.certain;
						}}
					/>
					{s.hedged}
				</label>
				<label class="row">
					<span>{s.loanMeaning}</span>
					<input
						class="field"
						value={loan.meaning ?? ''}
						oninput={(e) => (block.loan!.meaning = e.currentTarget.value)}
					/>
				</label>
				<label class="row">
					<span>{s.loanPinyin}</span>
					<input
						class="field"
						value={(loan.pinyin ?? []).join(', ')}
						oninput={(e) =>
							(block.loan!.pinyin = e.currentTarget.value
								.split(',')
								.map((p) => p.trim())
								.filter(Boolean))}
					/>
				</label>
				<label class="row">
					<span>{s.loanLater}</span>
					<input
						class="field glyph"
						lang="zh"
						value={loan.later ?? ''}
						oninput={(e) => (block.loan!.later = e.currentTarget.value)}
					/>
				</label>
			{/if}
			{@render warn('picture')}
		</div>
	</div>
</section>

<style>
	.facts {
		display: grid;
		gap: 0.875rem;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
		align-items: start;
	}
	.card {
		scroll-margin-top: 4rem;
	}
	.body {
		display: grid;
		gap: 0.5rem;
		justify-items: start;
		padding: 0.9rem 1.2rem 1.2rem;
	}
	h4 {
		margin: 0.8rem 0 0;
	}
	.reading {
		display: grid;
		grid-template-columns: 5rem minmax(0, 1fr) auto;
		gap: 0.5rem;
		align-items: center;
		width: 100%;
	}
	.pinyin {
		color: var(--accent);
		font-size: var(--text-lg);
	}
	.row {
		display: grid;
		gap: 0.25rem;
		width: 100%;
	}
	.field.glyph {
		width: 5rem;
		font-size: var(--text-xl);
		text-align: center;
	}
	.check {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		font-size: var(--text-sm);
	}
</style>
