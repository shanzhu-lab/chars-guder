<script lang="ts">
	import { loadGlyph } from '../lib/data';
	import type { Layer } from '../lib/view';

	/**
	 * A glyph stroke by stroke, each part in the color of its role, as Guzi draws it. With
	 * `onstroke` every stroke is a button, and `onhover` hears which one the pointer is on. Set in the font where there are no outlines.
	 */
	let {
		glyph,
		lang = 'zh-Hans',
		layers = [],
		onstroke,
		onhover,
		label
	}: {
		glyph: string;
		lang?: string;
		layers?: Layer[];
		onstroke?: (stroke: number) => void;
		onhover?: (stroke: number | null) => void;
		label?: (stroke: number) => string;
	} = $props();

	let loaded = $state<{ glyph: string; strokes: string[] | null } | null>(null);
	$effect(() => {
		const wanted = glyph;
		let live = true;
		loadGlyph(wanted).then((strokes) => {
			if (live) loaded = { glyph: wanted, strokes };
		});
		return () => {
			live = false;
		};
	});
	const drawn = $derived(loaded?.glyph === glyph ? loaded.strokes : null);
	const picking = $derived(layers.some((l) => l.on));

	function classOf(k: number) {
		const on = layers.find((l) => l.on && l.strokes.includes(k));
		if (on) return ['stroke', on.kind, 'on'];
		const other = layers.findLast((l) => !l.on && l.strokes.includes(k));
		return ['stroke', other?.kind ?? 'loose', picking && 'faded'];
	}
	const pressed = (k: number) => layers.some((l) => l.on && l.strokes.includes(k));

	function onkey(e: KeyboardEvent, k: number) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		onstroke?.(k);
	}
</script>

<span class="glyph" {lang}>
	{#if drawn}
		<svg viewBox="0 0 1024 1024" role={onstroke ? 'group' : 'img'} aria-label={glyph}>
			<g transform="scale(1, -1) translate(0, -900)">
				{#each drawn as d, k (k)}
					{#if onstroke}
						<path
							{d}
							class={[...classOf(k), 'pick']}
							role="button"
							tabindex="0"
							aria-label={label?.(k)}
							aria-pressed={pressed(k)}
							onclick={() => onstroke(k)}
							onpointerenter={() => onhover?.(k)}
							onpointerleave={() => onhover?.(null)}
							onkeydown={(e) => onkey(e, k)}
						/>
					{:else}
						<path
							{d}
							class={[...classOf(k), onhover && 'felt']}
							role="presentation"
							onpointerenter={() => onhover?.(k)}
							onpointerleave={() => onhover?.(null)}
						/>
					{/if}
				{/each}
			</g>
		</svg>
	{:else}
		{glyph}
	{/if}
</span>

<style>
	.glyph {
		display: inline-block;
		width: 1em;
		height: 1em;
		line-height: 1;
	}
	svg {
		display: block;
		width: 1em;
		height: 1em;
		overflow: visible;
	}
	.stroke {
		fill: var(--kind, var(--ink));
		transition: fill 0.15s;
	}
	.stroke.loose {
		fill: var(--ink);
	}
	.stroke.faded {
		fill: color-mix(in srgb, var(--muted) 45%, var(--surface));
	}
	.pick {
		cursor: pointer;
		stroke: transparent;
		stroke-width: 36;
		pointer-events: all;
	}
	.felt {
		pointer-events: all;
	}
	.pick:hover,
	.pick:focus-visible {
		stroke: color-mix(in srgb, var(--ink) 35%, transparent);
		stroke-width: 20;
		outline: none;
	}
</style>
