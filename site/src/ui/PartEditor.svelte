<script lang="ts">
	import { sectionsOf, type Lit, type Section } from '../lib/view';
	import type { Draft } from '../lib/draft.svelte';
	import { strings } from '../lib/i18n.svelte';
	import { attribute, FORMS, roleKind, type Form, type Part } from '../lib/model';

	/**
	 * Everything `entries.json` says of one part, each as something to click or to fill in:
	 * what it is and does, the words of Guder's that say so, and its other shapes. Its strokes
	 * and its place are picked in `PlacesEditor`.
	 */
	let {
		draft,
		index,
		marking,
		onmark,
		onlit
	}: {
		draft: Draft;
		index: number;
		marking: 'set' | 'add' | null;
		onmark: (how: 'set' | 'add' | null) => void;
		onlit: (what: Lit) => void;
	} = $props();

	const s = $derived(strings());
	const part = $derived(draft.block.parts[index]!);
	const kind = $derived(roleKind(part.role));
	const titles = $derived(Object.fromEntries(sectionsOf(s)) as Record<Section, string>);
	const letters = $derived(part.role.replace('?', ''));
	const hedged = $derived(part.role.endsWith('?'));
	const problems = $derived(draft.problems.filter((p) => p.part === index));
	const problemAt = (field: string) => problems.find((p) => p.field === field);

	const candidates = $derived([
		...new Set(
			[...draft.prose.text].filter(
				(g) => /[㐀-䶿一-鿿豈-﫿⺀-⿕\u{20000}-\u{2FA1F}]/u.test(g) && g !== draft.entry.char
			)
		)
	]);
	const parents = $derived([
		...new Set(
			draft.block.parts
				.filter((p, i) => i !== index)
				.flatMap((p) => [p.char, p.full, p.long, p.older])
				.filter((g): g is string => !!g)
		)
	]);

	const set = <K extends keyof Part>(key: K, value: Part[K] | undefined) => {
		if (value === undefined || value === '') delete part[key];
		else part[key] = value;
	};
	const flip = (key: 'review' | 'fold' | 'late') => set(key, part[key] ? undefined : true);
	const setChar = (char: string | null) => {
		part.char = char;
		attribute(part, draft.prose.text);
	};
	const setEvidence = (evidence: string) => {
		set('evidence', evidence);
		attribute(part, draft.prose.text);
	};
	const setRole = (role: string) => (part.role = role + (hedged ? '?' : ''));
</script>

{#snippet warn(field: string)}
	{#if problemAt(field)}<p class="problem">{s.problem(problemAt(field)!)}</p>{/if}
{/snippet}

{#snippet text(
	key: 'meaning' | 'reading' | 'full' | 'long' | 'older' | 'variant' | 'alternative' | 'from' | 'note' | 'glyph' | 'as',
	zh: boolean
)}
	<label class="row">
		<span class="name">{s.fields[key]}</span>
		<input
			class="field"
			lang={zh ? 'zh' : undefined}
			value={part[key] ?? ''}
			oninput={(e) => set(key, e.currentTarget.value)}
			autocomplete="off"
			spellcheck="false"
		/>
		<span class="hint">{s.help[key]}</span>
		{@render warn(key)}
	</label>
{/snippet}

<section class={['editor', 'card', kind]} aria-label={s.partTitle}>
	<h3 class="title">
		{#if part.char || part.glyph}<span class="head" lang="zh">{part.char || part.glyph}</span>{/if}
		{s.role(part.role)}
		{#if part.meaning}<span class="also">„{part.meaning}“</span>{/if}
		{#if part.reading}<span class="also">{part.reading}</span>{/if}
		{#if part.parent}<span class="also">{s.inside} <span lang="zh">{part.parent}</span></span>
		{:else if part.form}<span class="also">{s.form[part.form]}</span>{/if}
	</h3>

	<details id="part-{index}-what" onpointerenter={() => onlit('part')} onpointerleave={() => onlit(null)} open>
		<summary>{titles.what}</summary>
		<div class="grid">
			<div class="row">
				<span class="name">{s.fields.role}</span>
				<div class="choice">
					{#each ['S', 'P', 'SP', 'PS', 'K'] as role (role)}
						<button
							type="button"
							class={['option', roleKind(role), letters === role && 'on']}
							aria-pressed={letters === role}
							onclick={() => setRole(role)}
						>
							{s.role(role)}
						</button>
					{/each}
				</div>
				<label class="check">
					<input type="checkbox" checked={hedged} onchange={() => (part.role = letters + (hedged ? '' : '?'))} />
					{s.hedged}
				</label>
				<label class="check">
					<input type="checkbox" checked={!!part.review} onchange={() => flip('review')} />
					{s.flags.review}
				</label>
				{@render warn('role')}
			</div>

			<div class="row">
				<span class="name">{s.fields.char}</span>
				<label class="check">
					<input
						type="checkbox"
						checked={part.char === null}
						onchange={(e) => setChar(e.currentTarget.checked ? null : (part.glyph ?? candidates[0] ?? ''))}
					/>
					{s.onlyMeaning}
				</label>
				{#if part.char !== null}
					<input
						class="field glyph"
						lang="zh"
						value={part.char}
						oninput={(e) => setChar(e.currentTarget.value)}
						autocomplete="off"
						aria-label={s.fields.char}
					/>
					<div class="chips" lang="zh">
						{#each candidates as g (g)}
							<button type="button" class={['chip', part.char === g && 'on']} onclick={() => setChar(g)}>
								{g}
							</button>
						{/each}
					</div>
					<span class="hint">{s.help.char}</span>
				{/if}
				{@render warn('char')}
			</div>
			{#if part.char === null}
				{@render text('glyph', true)}
				{@render text('as', true)}
			{/if}
			{@render text('meaning', false)}
			{@render text('reading', false)}
		</div>
	</details>

	<details id="part-{index}-evidence" onpointerenter={() => onlit('evidence')} onpointerleave={() => onlit(null)} open>
		<summary>{titles.evidence}</summary>
		<div class="grid">
			<div class="row">
				<textarea
					class="field"
					rows="2"
					value={part.evidence ?? ''}
					oninput={(e) => setEvidence(e.currentTarget.value)}
					aria-label={s.fields.evidence}></textarea>
				<div class="choice">
					<button
						type="button"
						class={['button', marking === 'set' && 'primary']}
						onclick={() => onmark(marking === 'set' ? null : 'set')}
					>
						{s.markEvidence}
					</button>
					{#if part.evidence}
						<button
							type="button"
							class={['button', marking === 'add' && 'primary']}
							onclick={() => onmark(marking === 'add' ? null : 'add')}
						>
							{s.addEvidence}
						</button>
					{/if}
				</div>
				<span class="hint">{marking ? s.markNow : s.help.evidence}</span>
				{@render warn('evidence')}
			</div>
		</div>
	</details>

	<details
		id="part-{index}-forms"
		onpointerenter={() => onlit('part')}
		onpointerleave={() => onlit(null)}
		open={!!part.form ||
			!!part.full ||
			!!part.long ||
			!!part.older ||
			!!part.variant ||
			!!part.from ||
			!!part.parent ||
			!!part.trad?.as}
	>
		<summary>{titles.forms}</summary>
		<div class="grid">
			<div class="row">
				<span class="name">{s.fields.form}</span>
				<div class="choice">
					{#each [undefined, ...FORMS] as form (form ?? 'heute')}
						<button
							type="button"
							class={['option', part.form === form && 'on']}
							aria-pressed={part.form === form}
							onclick={() => set('form', form as Form | undefined)}
						>
							{s.form[form ?? 'heute']}
						</button>
					{/each}
				</div>
				<span class="hint">{s.help.form}</span>
				{@render warn('form')}
			</div>
			<div class="row">
				<span class="name">{s.fields.parent}</span>
				<div class="choice">
					{#each ['', ...new Set([...parents, ...(part.parent ? [part.parent] : [])])] as g (g)}
						<button
							type="button"
							class={['option', (part.parent ?? '') === g && 'on']}
							aria-pressed={(part.parent ?? '') === g}
							onclick={() => set('parent', g)}
						>
							{#if g}<span lang="zh">{g}</span>{:else}{s.noParent}{/if}
						</button>
					{/each}
				</div>
				<span class="hint">{s.help.parent}</span>
				{@render warn('parent')}
			</div>
			{@render text('full', true)}
			{@render text('long', true)}
			{#if part.trad}
				<label class="row">
					<span class="name">{s.fields['trad.as']}</span>
					<input
						class="field"
						lang="zh-Hant"
						value={part.trad.as ?? ''}
						oninput={(e) => {
							if (e.currentTarget.value) part.trad!.as = e.currentTarget.value;
							else delete part.trad!.as;
						}}
						autocomplete="off"
						spellcheck="false"
					/>
					<span class="hint">{s.help['trad.as']}</span>
				</label>
			{/if}
			{@render text('older', true)}
			{@render text('variant', true)}
			{@render text('alternative', false)}
			{@render text('from', true)}
		</div>
	</details>

	<details
		id="part-{index}-more"
		onpointerenter={() => onlit('part')}
		onpointerleave={() => onlit(null)}
		open={!!part.note || !!part.fold || !!part.late}
	>
		<summary>{titles.more}</summary>
		<div class="grid">
			{@render text('note', false)}
			<label class="check">
				<input type="checkbox" checked={!!part.fold} onchange={() => flip('fold')} />
				{s.flags.fold}
			</label>
			<label class="check">
				<input type="checkbox" checked={!!part.late} onchange={() => flip('late')} />
				{s.flags.late}
			</label>
		</div>
	</details>
</section>

<style>
	.editor {
		border-color: var(--kind);
		padding-bottom: 0.6rem;
	}
	.also {
		font-weight: 400;
	}
	details {
		scroll-margin-top: 4rem;
		margin: 0 1.2rem;
		padding: 0.8rem 0;
	}
	details + details {
		border-top: 1px solid var(--line);
	}
	summary {
		cursor: pointer;
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	summary :global([lang]) {
		font-size: 1.2em;
	}
	.grid {
		display: grid;
		gap: 1rem 1.5rem;
		padding-top: 0.8rem;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
		align-items: start;
	}
	.row {
		display: grid;
		gap: 0.35rem;
		align-content: start;
		justify-items: start;
	}
	.name {
		font-weight: 600;
	}
	.field.glyph {
		width: 5rem;
		font-size: var(--text-xl);
		text-align: center;
	}
	textarea.field {
		font-family: var(--font-prose);
		resize: vertical;
	}
	.choice {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
	}
	.option {
		padding: 0.25rem 0.8rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--surface);
		cursor: pointer;
	}
	.option:hover {
		border-color: var(--kind, var(--accent));
	}
	.option.on {
		background: var(--kind-soft, var(--line));
		border-color: var(--kind, var(--ink));
		color: var(--kind-ink, var(--ink));
		font-weight: 600;
	}
	.check {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		font-size: var(--text-sm);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}
	.chip {
		min-width: 2rem;
		padding: 0.05rem 0.3rem;
		font-size: var(--text-xl);
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--surface);
		cursor: pointer;
	}
	.chip:hover,
	.chip.on {
		border-color: var(--kind);
		background: var(--kind-soft);
	}
</style>
