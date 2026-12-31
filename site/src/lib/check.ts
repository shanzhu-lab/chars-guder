import {
	FORMS,
	glyphs,
	PART_KEYS,
	patched,
	quoted,
	strokesOf,
	TYPES,
	type Block,
	type Entry,
	type Part
} from './model';

/**
 * Something in a block that the build would stop at. `part` is the index of the part it is
 * about, or null for the entry, `field` the key to set right, and `key` with `args` the
 * message, which `i18n` words in both languages.
 */
export interface Problem {
	part: number | null;
	field: string;
	key: ProblemKey;
	args: string[];
}

export type ProblemKey =
	| 'patchMatch'
	| 'brokenRef'
	| 'readingMissing'
	| 'glossReading'
	| 'kind'
	| 'pictureMeaning'
	| 'unknownKeys'
	| 'role'
	| 'form'
	| 'oneGlyph'
	| 'paths'
	| 'tradWithoutLong'
	| 'strokeRanges'
	| 'noOutlines'
	| 'strokeCount'
	| 'visibleNeeds'
	| 'evidence'
	| 'extraGlyph'
	| 'meaningNeeded'
	| 'glyphNotInProse'
	| 'headword'
	| 'glyphIsReviews'
	| 'notInProse'
	| 'sameAsChar'
	| 'readingNotInProse'
	| 'twice'
	| 'inStray'
	| 'parent';

const ROLE = /^(K|S|P|SP|PS)\??$/;
const OPERATORS = '⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻⿼⿽㇯⿾⿿';
const PATH = new RegExp(`^(?:[${OPERATORS}]\\d)*$`, 'u');
const RANGES = /^\d+(?:-\d+)?(?: \d+(?:-\d+)?)*$/;
const BROKEN_NR = /Nr(?!\.\s?\d)|[Vv]gl\.\s*\d/;
const KIND = new RegExp(`^(?:${TYPES.join('|')})(?:\\+(?:${TYPES.join('|')}))?$`);

type Found = [field: string, key: ProblemKey, ...args: string[]];

function vet(p: Part, text: string, entry: Entry): Found | null {
	const head = entry.char;
	const long = entry.traditional;
	const counts = entry.counts;
	const unknown = Object.keys(p).filter((k) => !(PART_KEYS as readonly string[]).includes(k));
	if (unknown.length) return ['char', 'unknownKeys', unknown.join(', ')];
	if (typeof p.role !== 'string' || !ROLE.test(p.role)) return ['role', 'role'];
	if (p.form !== undefined && !FORMS.includes(p.form)) return ['form', 'form'];
	const char = p.char;
	if (char !== null && glyphs(char).length !== 1) return ['char', 'oneGlyph'];

	for (const [where, at] of [
		['at', p.at],
		['trad.at', p.trad?.at]
	] as const) {
		if (at === undefined || at === null) continue;
		const paths = at.split(' ');
		if (!paths.every((q) => PATH.test(q)) || new Set(paths).size !== paths.length) return [where, 'paths'];
	}
	if (p.trad !== undefined && !long) return ['trad', 'tradWithoutLong'];
	for (const [where, glyph, ks] of [
		['strokes', head, p.strokes],
		['trad.strokes', long, p.trad?.strokes],
		...Object.entries(p.in ?? {}).map(([g, ks]) => [`in.${g}`, g, ks] as const)
	] as const) {
		if (ks === undefined || ks === null) continue;
		const list = strokesOf(ks);
		if (!RANGES.test(ks) || list.some((k, i) => i > 0 && k <= list[i - 1]!)) return [where, 'strokeRanges'];
		if (glyph === null || !(glyph in counts)) return [where, 'noOutlines', glyph ?? ''];
		if ((list.at(-1) ?? 0) >= counts[glyph]!) return [where, 'strokeCount', glyph, String(counts[glyph])];
	}

	if (p.visible) {
		if (char === null || p.at === undefined) return ['at', 'visibleNeeds'];
		if (p.evidence && !quoted(p.evidence, text)) return ['evidence', 'evidence'];
		return null;
	}
	if (p.extra) return char !== null ? null : ['char', 'extraGlyph'];

	if (char === null) {
		if (!p.meaning) return ['meaning', 'meaningNeeded'];
	} else {
		if (!text.includes(char)) return ['char', 'glyphNotInProse', char];
		if (char === head && (!long || p.parent || p.form)) return ['char', 'headword'];
	}
	if (p.glyph !== undefined && char !== null) return ['glyph', 'glyphIsReviews'];
	if (!quoted(p.evidence, text)) return ['evidence', 'evidence'];
	for (const k of ['full', 'parent'] as const) {
		if (p[k] && !text.includes(p[k])) return [k, 'notInProse', p[k]];
	}
	for (const k of ['full', 'long', 'older', 'variant'] as const) {
		if (p[k] && p[k] === char) return [k, 'sameAsChar'];
	}
	for (const k of ['long', 'older', 'variant'] as const) {
		const v = p[k];
		if (v && (k === 'variant' ? v.split('/') : [v]).some((g) => glyphs(g).length !== 1 || !text.includes(g))) {
			return [k, 'notInProse', v];
		}
	}
	if (p.reading && p.reading.split('/').some((r) => !text.includes(`/${r}/`))) {
		return ['reading', 'readingNotInProse', p.reading];
	}
	return null;
}

/**
 * What the build would stop at in `block`, the block of `entry` as it is to be. It follows
 * `builder/guder/parts.py` and the checks of `builder/guder/parse.py` that read the block.
 * The readings are the ones the site's data was built with: where a patch changes the
 * header of the prose, only the build reads them again.
 */
export function check(entry: Entry, block: Block): Problem[] {
	const out: Problem[] = [];
	const { text, failed } = patched(entry.printed, block.patch);
	for (const n of failed) out.push({ part: null, field: 'patch', key: 'patchMatch', args: [block.patch![n]![0]] });
	const broken = BROKEN_NR.exec(text);
	if (broken) {
		const near = text.slice(Math.max(0, broken.index - 20), broken.index + broken[0].length + 20);
		out.push({ part: null, field: 'patch', key: 'brokenRef', args: [near] });
	}
	for (const [py, gloss] of block.readings ?? []) {
		if (!text.includes(`/${py}/ „${gloss}“`)) {
			out.push({ part: null, field: 'readings', key: 'readingMissing', args: [py, gloss] });
		}
	}
	const known = new Set([...entry.readings.map((r) => r.pinyin), ...(block.readings ?? []).map(([py]) => py)]);
	for (const py of Object.keys(block.glosses ?? {})) {
		if (!known.has(py)) out.push({ part: null, field: 'glosses', key: 'glossReading', args: [py] });
	}
	if (block.kind) {
		const all = typeof block.kind === 'string' ? [block.kind] : [block.kind.long, block.kind.short ?? TYPES[0]];
		if (!all.every((k) => KIND.test(k))) out.push({ part: null, field: 'kind', key: 'kind', args: [] });
	}
	if (block.picture && !block.picture.meaning) {
		out.push({ part: null, field: 'picture', key: 'pictureMeaning', args: [] });
	}

	const seen = new Set<string>();
	let bad = false;
	block.parts.forEach((p, i) => {
		let found = vet(p, text, entry);
		const k = JSON.stringify([p.char, p.full ?? null, p.parent ?? null]);
		if (!found && !p.extra && p.char !== null && seen.has(k)) found = ['char', 'twice'];
		seen.add(k);
		if (found) {
			bad = true;
			const [field, key, ...args] = found;
			out.push({ part: i, field, key, args });
		}
	});
	if (bad) return out;

	const comps = block.parts.filter((p) => !p.parent);
	const others = new Set(
		comps
			.filter((p) => p.in && (p.form === 'historisch' || p.form === 'traditionell'))
			.map((p) => Object.keys(p.in!)[0]!)
	);
	const of = new Set(comps.flatMap((c) => [c.char, c.full, c.long, c.older, c.variant]).filter(Boolean));
	block.parts.forEach((p, i) => {
		if (!p.parent) {
			const stray = Object.keys(p.in ?? {}).find((g) => !others.has(g));
			if (stray) out.push({ part: i, field: 'in', key: 'inStray', args: [stray] });
		}
	});
	const subs = block.parts.map((p, i) => [p, i] as const).filter(([p]) => p.parent);
	const placed = new Set<number>();
	for (let round = 0; round < subs.length; round++) {
		for (const [p, i] of subs) {
			if (placed.has(i) || !of.has(p.parent)) continue;
			placed.add(i);
			if (p.char) of.add(p.char);
		}
	}
	for (const [p, i] of subs) {
		if (!placed.has(i)) out.push({ part: i, field: 'parent', key: 'parent', args: [p.parent!] });
	}
	return out;
}
