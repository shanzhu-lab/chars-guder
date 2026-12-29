<script lang="ts">
	import type { Draft } from '../lib/draft.svelte';
	import type { Problem } from '../lib/check';
	import { strings } from '../lib/i18n.svelte';
	import { correctionOf, fileOf, githubUrl, LONGEST_URL, mailUrl, nameOf, toFragment } from '../lib/submit';

	/**
	 * What the build would still stop at in a correction, and the two ways to send it: as a
	 * pull request through GitHub's own page, or as a mail.
	 * A remark or a name goes into the pull request or the mail itself.
	 */
	let { draft, onproblem }: { draft: Draft; onproblem: (problem: Problem) => void } = $props();

	const s = $derived(strings());
	const correction = $derived(correctionOf(draft.entry, draft.block));
	const link = $derived(`${location.origin}${import.meta.env.BASE_URL}${draft.entry.rank}#${toFragment(correction)}`);
	const description = $derived(
		[
			`Nr.${draft.entry.rank} ${draft.entry.char}`,
			...draft.changes.map(
				(c) => `- ${c.part ? c.part + ' ' : ''}${s.fieldName(c.field)}: ${c.from ?? '∅'} → ${c.to ?? '∅'}`
			)
		].join('\n')
	);
	const name = $derived(nameOf(correction));
	const github = $derived(githubUrl(correction, name, description));
	const tooLong = $derived(github.length > LONGEST_URL);
	const blocked = $derived(draft.problems.length > 0);
	let way = $state<'github' | 'mail' | null>(null);
	let copied = $state<string | null>(null);

	async function copy(what: string, text: string) {
		try {
			await navigator.clipboard.writeText(text);
			copied = what;
			setTimeout(() => (copied = null), 2000);
		} catch {
			copied = null;
		}
	}
</script>

<section class="card send" aria-label={s.sendTitle}>
	{#if blocked}
		<div class="problems">
			<h3 class="label">{s.problemsTitle}</h3>
			<p class="hint">{s.problemsHint}</p>
			<ul>
				{#each draft.problems as p, n (n)}
					<li>
						<button type="button" class="settle" onclick={() => onproblem(p)}>
							{#if p.part !== null}<span lang="zh">{draft.block.parts[p.part]?.char ?? '∅'}</span>{/if}
							{s.problem(p)}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div class="ways">
		<button
			type="button"
			class={['button', way !== 'mail' && 'primary']}
			disabled={blocked}
			onclick={() => (way = 'github')}
		>
			{s.viaGithub}
		</button>
		<button type="button" class={['button', way === 'mail' && 'primary']} onclick={() => (way = 'mail')}>
			{s.viaMail}
		</button>
	</div>

	{#if way === 'github' && !blocked}
		<div class="steps">
			<p>{s.githubIntro}</p>
			<ol>
				{#if tooLong}
					<li>
						{s.githubCopy}
						<button type="button" class="button" onclick={() => copy('file', fileOf(correction))}>
							{copied === 'file' ? s.copied : s.copyText}
						</button>
					</li>
					<li>
						<a
							class="button primary"
							href={githubUrl(correction, name, description, false)}
							target="_blank"
							rel="noopener"
						>
							{s.githubOpen}
						</a>
						{s.githubPaste}
					</li>
				{:else}
					<li><a class="button primary" href={github} target="_blank" rel="noopener">{s.githubOpen}</a></li>
				{/if}
				<li>{s.githubCommit}</li>
				<li>{s.githubPropose}</li>
				<li>{s.githubCreate}</li>
			</ol>
			<p class="hint">{s.githubAfter}</p>
		</div>
	{:else if way === 'mail'}
		<div class="steps">
			<p>{s.mailIntro}</p>
			<div class="ways">
				<a class="button primary" href={mailUrl(correction, description)}>{s.mailOpen}</a>
				<button type="button" class="button" onclick={() => copy('mail', `${description}\n\n${fileOf(correction)}`)}>
					{copied === 'mail' ? s.copied : s.copyText}
				</button>
			</div>
			<p class="hint">{s.mailAfter}</p>
		</div>
	{/if}
	<div class="link">
		<button type="button" class="button" onclick={() => copy('link', link)}>
			{copied === 'link' ? s.copied : s.copyLink}
		</button>
		<p class="hint">{s.copyLinkHint}</p>
	</div>
	<p class="hint">{s.license}</p>
</section>

<style>
	.send {
		padding: 1rem 1.2rem 1.2rem;
		display: grid;
		gap: 0.9rem;
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.link {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0.75rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--line);
	}
	.problems {
		padding: 0.8rem 1rem;
		border: 1px solid var(--accent);
		border-radius: 8px;
		background: var(--accent-soft);
		display: grid;
		gap: 0.4rem;
	}
	.problems ul {
		margin: 0;
		padding-left: 1.2rem;
	}
	.settle {
		padding: 0;
		border: 0;
		background: none;
		text-align: left;
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.steps {
		padding: 0.9rem 1rem;
		border: 1px solid var(--line);
		border-radius: 8px;
		display: grid;
		gap: 0.6rem;
	}
	.steps p {
		margin: 0;
	}
	ol {
		margin: 0;
		padding-left: 1.4rem;
		display: grid;
		gap: 0.5rem;
	}
</style>
