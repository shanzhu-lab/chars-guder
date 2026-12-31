<script lang="ts">
	import { loadEntry, loadIndex, type Index } from './lib/data';
	import { locale, setLang, strings } from './lib/i18n.svelte';
	import type { Block, Entry } from './lib/model';
	import { fromFragment, type Correction } from './lib/submit';
	import Compare from './ui/Compare.svelte';
	import Editor from './ui/Editor.svelte';
	import List from './ui/List.svelte';

	const s = $derived(strings());

	interface Route {
		rank: number | null;
		query: string;
		correction: Correction | null;
		render: boolean;
	}
	const BASE = import.meta.env.BASE_URL;
	function read(): Route {
		const q = new URLSearchParams(location.search);
		const correction = fromFragment(location.hash);
		const z = /^(\d+)\/?$/.exec(location.pathname.slice(BASE.length))?.[1];
		return {
			rank: correction?.entry ?? (z ? Number(z) : null),
			query: q.get('q') ?? '',
			correction,
			render: q.has('render')
		};
	}
	let route = $state(read());
	let adopted = $state.raw<Block | undefined>();
	let index = $state.raw<Index | null>(null);
	let entry = $state.raw<Entry | null | undefined>();
	let failed = $state(false);

	loadIndex().then(
		(i) => (index = i),
		() => (failed = true)
	);
	$effect(() => {
		const rank = route.rank;
		entry = undefined;
		if (rank === null) return;
		let live = true;
		loadEntry(rank).then(
			(e) => {
				if (live) entry = e;
			},
			() => (failed = true)
		);
		return () => {
			live = false;
		};
	});
	$effect(() => {
		document.documentElement.lang = locale.lang;
		document.title = route.rank && entry ? `${entry.char} – ${s.title}` : s.title;
	});

	const hrefOf = (rank: number) => `${BASE}${rank}`;

	function go(url: string) {
		history.pushState(null, '', url);
		adopted = undefined;
		route = read();
		scrollTo(0, 0);
	}
	function onclick(e: MouseEvent) {
		const a = (e.target as Element).closest('a');
		if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== location.origin) return;
		if (!/^(\d+\/?)?$/.test(a.pathname.slice(BASE.length)) || !a.pathname.startsWith(BASE)) return;
		e.preventDefault();
		go(a.href);
	}
	function search(query: string) {
		const url = query ? `${BASE}?q=${encodeURIComponent(query)}` : BASE;
		if (route.rank === null) history.replaceState(null, '', url);
		else history.pushState(null, '', url);
		route = read();
	}
	function edit(correction: Correction) {
		adopted = correction.block;
		history.pushState(null, '', hrefOf(correction.entry));
		route = read();
	}

	type Theme = 'light' | 'dark';
	let theme = $state<Theme>(
		(document.documentElement.dataset.theme as Theme | undefined) ??
			(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
	);
	function toggleTheme() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.dataset.theme = theme;
		try {
			localStorage.setItem('chars-guder:theme', theme);
		} catch {
			return;
		}
	}
</script>

<svelte:window onpopstate={() => ((adopted = undefined), (route = read()))} />
<svelte:document {onclick} />

{#if !route.render}
	<header>
		<div class="bar">
			<a class="brand" href={BASE} aria-label={s.title}>
				<span class="name">{s.title}</span>
			</a>
			<search>
				<label class="visually-hidden" for="search">{s.search}</label>
				<input
					id="search"
					type="search"
					placeholder={s.searchHint}
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					value={route.query}
					oninput={(e) => search(e.currentTarget.value)}
				/>
			</search>
			<nav aria-label={s.settings}>
				<button
					type="button"
					onclick={() => setLang(locale.lang === 'de' ? 'en' : 'de')}
					title={s.otherLanguage}
					aria-label={s.otherLanguage}
				>
					{locale.lang === 'de' ? 'EN' : 'DE'}
				</button>
				<button
					type="button"
					onclick={toggleTheme}
					title={theme === 'dark' ? s.light : s.dark}
					aria-label={theme === 'dark' ? s.light : s.dark}
				>
					<span lang="zh-Hans" aria-hidden="true">{theme === 'dark' ? '日' : '月'}</span>
				</button>
			</nav>
		</div>
	</header>
{/if}

<main>
	{#if failed}
		<p class="hint">{s.failed}</p>
	{:else if route.rank === null}
		{#if index}<List {index} query={route.query} href={hrefOf} />{:else}<p class="hint">
				{s.loading}
			</p>{/if}
	{:else if entry === undefined}
		<p class="hint">{s.loading}</p>
	{:else if entry === null}
		<p class="hint">{s.noEntry(route.rank)}</p>
	{:else if route.correction}
		<Compare {entry} correction={route.correction} render={route.render} onedit={() => edit(route.correction!)} />
	{:else}
		{#key entry.rank}
			<Editor {entry} from={adopted} />
		{/key}
	{/if}
</main>

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 10;
		background: var(--bg);
		border-bottom: 1px solid var(--line);
	}
	.bar {
		max-width: var(--page);
		margin: 0 auto;
		padding: calc(0.6rem + env(safe-area-inset-top)) calc(var(--gutter) + env(safe-area-inset-right)) 0.6rem
			calc(var(--gutter) + env(safe-area-inset-left));
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		color: var(--ink);
		text-decoration: none;
	}
	.name {
		font-family: var(--font-prose);
		font-size: var(--text-xl);
		font-weight: 600;
		letter-spacing: 0.01em;
	}
	search {
		max-width: 34rem;
		width: 100%;
		justify-self: center;
	}
	input {
		width: 100%;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 999px;
		height: 2.4rem;
		padding: 0 1rem;
	}
	input::placeholder {
		color: var(--muted);
	}
	nav {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}
	nav button {
		min-width: 2.2rem;
		height: 2.2rem;
		border: 0;
		border-radius: 999px;
		background: none;
		color: var(--muted);
		cursor: pointer;
	}
	nav button:hover {
		color: var(--accent);
		background: var(--accent-soft);
	}
	@media (max-width: 40rem) {
		.name {
			display: none;
		}
	}
</style>
