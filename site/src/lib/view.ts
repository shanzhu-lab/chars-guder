import type { Strings } from './i18n.svelte';
import { rangesOf, roleKind, strokesOf, type Block, type Entry, type Part, type RoleKind } from './model';

/** The strokes of one part in a glyph, in the color of its role. The one being edited is `on`. */
export interface Layer {
	kind: RoleKind;
	strokes: number[];
	on: boolean;
}

/** What of an entry's card the pointer's place in an editor speaks of. */
export type Lit = 'part' | 'evidence' | 'readings' | 'kind' | null;

/** One section of the editor of a part. */
export type Section = 'what' | 'evidence' | 'forms' | 'more';

/** The sections the editor of a part has, in their order, with their titles. */
export function sectionsOf(s: Strings): [Section, string][] {
	return [
		['what', s.secWhat],
		['evidence', s.secEvidence],
		['forms', s.secForms],
		['more', s.secMore]
	];
}

/** One glyph an entry is drawn in, and the strokes a part has there. */
export interface Plate {
	glyph: string;
	lang: string;
	is: 'today' | 'long' | 'other';
	strokes: (p: Part) => number[];
}

/**
 * The glyphs of an entry: today's, the traditional one, and the other forms its parts stand
 * in (`in`), each with where a part keeps its strokes for it.
 */
export function platesOf(entry: Entry, block: Block): Plate[] {
	const others = [...new Set(block.parts.flatMap((p) => Object.keys(p.in ?? {})))];
	const out: Plate[] = [
		{
			glyph: entry.char,
			lang: 'zh-Hans',
			is: 'today',
			strokes: (p) => strokesOf(p.strokes)
		}
	];
	if (entry.traditional) {
		out.push({
			glyph: entry.traditional,
			lang: 'zh-Hant',
			is: 'long',
			strokes: (p) => strokesOf(p.trad?.strokes)
		});
	}
	for (const glyph of others) {
		out.push({
			glyph,
			lang: 'zh-Hant',
			is: 'other',
			strokes: (p) => strokesOf(p.in?.[glyph])
		});
	}
	return out;
}

/** Whether a part stands in the glyph of a plate, null where its `form` alone says so. */
export function standsIn(plate: Plate, p: Part): boolean | null {
	if (plate.is === 'today' || (plate.is === 'long' && p.form === 'traditionell')) return null;
	return plate.is === 'long' ? !!p.trad : plate.glyph in (p.in ?? {});
}

/** Let a part stand in the glyph of a plate, or take it out with its strokes and place there. */
export function setStandsIn(plate: Plate, p: Part, on: boolean): void {
	if (plate.is === 'long') {
		if (on) p.trad = {};
		else delete p.trad;
	} else if (on) p.in = { ...p.in, [plate.glyph]: null };
	else if (p.in) {
		delete p.in[plate.glyph];
		if (!Object.keys(p.in).length) delete p.in;
	}
}

/** Give a part one stroke of a plate, or take it from it. */
export function toggleStroke(plate: Plate, p: Part, k: number): void {
	const ks = plate.strokes(p);
	const ranges = rangesOf(ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]);
	if (plate.is === 'other') {
		p.in = { ...p.in, [plate.glyph]: ranges ?? null };
		return;
	}
	if (plate.is === 'long') p.trad ??= {};
	const at = plate.is === 'long' ? p.trad! : p;
	if (ranges) at.strokes = ranges;
	else delete at.strokes;
}

/** Whether a problem with a field of a part is about its strokes or its place in a glyph. */
export function isPlacing(field: string): boolean {
	return /^(at|strokes|trad|in)(\.|$)/.test(field);
}

/**
 * The parts of a block as the layers of a plate: every part of the glyph itself, and of the
 * parts of parts only the selected one, which is drawn over its component.
 */
export function layersOf(plate: Plate, block: Block, selected: number | null): Layer[] {
	return block.parts
		.map((p, i) => ({ kind: roleKind(p.role), strokes: plate.strokes(p), on: i === selected, sub: !!p.parent }))
		.filter((l) => l.on || !l.sub);
}

/** The part a stroke of a plate belongs to, the last of them where parts share it, or null. */
export function ownerOf(plate: Plate, block: Block, k: number): number | null {
	const at = block.parts.findLastIndex((p) => !p.parent && plate.strokes(p).includes(k));
	return at < 0 ? null : at;
}

/** The readings of an entry with their glosses, as the block leaves them. */
export function readingsOf(entry: Entry, block: Block): { pinyin: string; gloss: string | null }[] {
	return [
		...entry.readings.map((r) => ({ pinyin: r.pinyin, gloss: block.glosses?.[r.pinyin] ?? r.gloss })),
		...(block.readings ?? []).map(([pinyin, gloss]) => ({ pinyin, gloss: block.glosses?.[pinyin] ?? gloss }))
	];
}
