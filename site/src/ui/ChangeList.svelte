<script lang="ts">
	import type { Change } from '../lib/diff';
	import type { Part } from '../lib/model';
	import { strings } from '../lib/i18n.svelte';

	/** The changes of a correction, one to a line: what was, and what is to be. */
	let { changes }: { changes: Change[] } = $props();
	const s = $derived(strings());

	/** A whole part in words, where a change adds or removes one. */
	function brief(c: Change): string {
		const part = JSON.parse((c.to ?? c.from)!) as Part;
		return [s.role(part.role), part.meaning && `„${part.meaning}“`, part.reading].filter(Boolean).join(' ');
	}
</script>

<ul class="changes">
	{#each changes as c, n (n)}
		<li>
			<span class="where">
				{#if c.part}<span class="part" lang="zh">{c.part}</span>{/if}
				{s.fieldName(c.field)}
			</span>
			<span class="what">
				{#if c.field === 'added'}<ins>{brief(c)}</ins>
				{:else if c.field === 'removed'}<del>{brief(c)}</del>
				{:else}
					{#if c.from !== null}<del>{c.from}</del>{/if}
					{#if c.from !== null && c.to !== null}<span class="arrow">→</span>{/if}
					{#if c.to !== null}<ins>{c.to}</ins>{/if}
				{/if}
			</span>
		</li>
	{/each}
</ul>

<style>
	.changes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.45rem;
	}
	li {
		display: grid;
		grid-template-columns: minmax(8rem, 13rem) minmax(0, 1fr);
		gap: 0.2rem 1rem;
		align-items: baseline;
	}
	.where {
		font-size: var(--text-sm);
		color: var(--muted);
	}
	.part {
		font-size: var(--text-lg);
		color: var(--ink);
		margin-right: 0.3rem;
	}
	.what {
		overflow-wrap: anywhere;
	}
	del {
		color: var(--muted);
		background: color-mix(in srgb, var(--accent) 12%, transparent);
		border-radius: 3px;
		padding: 0 0.15rem;
	}
	ins {
		text-decoration: none;
		background: color-mix(in srgb, #2e7d32 20%, transparent);
		border-radius: 3px;
		padding: 0 0.15rem;
	}
	.arrow {
		color: var(--muted);
		margin: 0 0.2rem;
	}
	@media (max-width: 40rem) {
		li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
