/** The block of one entry in `entries.json`, as `docs/BUILD.md` describes it. */
export interface Block {
	char: string;
	patch?: [string, string][];
	glosses?: Record<string, string>;
	readings?: [string, string][];
	kind?: Kind;
	loan?: Loan;
	picture?: Picture;
	parts: Part[];
}

/** The type of a glyph: „形聲“, „會意+形聲“, or that of the long form with the short one's beside it. */
export type Kind = string | { long: string; short?: string };

export interface Loan {
	phonetic: boolean;
	certain?: boolean;
	pinyin?: string[];
	meaning?: string;
	later?: string;
}

export interface Picture {
	certain?: boolean;
	meaning: string;
}

/** A part in the traditional glyph, where it differs from today's. */
export interface Trad {
	at?: string | null;
	as?: string;
	strokes?: string;
}

export type Form = 'traditionell' | 'historisch' | 'japanisch';

export interface Part {
	char: string | null;
	glyph?: string;
	as?: string;
	role: string;
	review?: true;
	extra?: true;
	visible?: true;
	form?: Form;
	full?: string;
	long?: string;
	older?: string;
	variant?: string;
	alternative?: string;
	from?: string;
	meaning?: string;
	reading?: string;
	note?: string;
	parent?: string;
	fold?: true;
	late?: true;
	at?: string;
	strokes?: string;
	trad?: Trad;
	in?: Record<string, string | null>;
	evidence?: string;
}

/** One entry as the site's data has it: Guder's prose, and the block that is edited. */
export interface Entry {
	rank: number;
	char: string;
	traditional: string | null;
	printed: string;
	readings: { pinyin: string; gloss: string | null }[];
	block: Block;
	base: string;
	counts: Record<string, number>;
}

export const ENTRY_KEYS = ['char', 'patch', 'glosses', 'readings', 'kind', 'loan', 'picture', 'parts'] as const;
export const PART_KEYS = [
	'char',
	'glyph',
	'as',
	'role',
	'review',
	'extra',
	'visible',
	'form',
	'full',
	'long',
	'older',
	'variant',
	'alternative',
	'from',
	'meaning',
	'reading',
	'note',
	'parent',
	'fold',
	'late',
	'at',
	'strokes',
	'trad',
	'in',
	'evidence'
] as const;
export const FORMS: Form[] = ['traditionell', 'historisch', 'japanisch'];
export const TYPES = ['象形', '指事', '會意', '形聲'] as const;
export const FLAGS = ['review', 'extra', 'visible', 'fold', 'late'] as const;

export type RoleKind = 'signifikum' | 'phonetikum' | 'beides' | 'komponente';

/** What a part does, by which its pill and its strokes are colored. */
export function roleKind(role: string): RoleKind {
	const r = role.replace('?', '');
	return r === 'S' ? 'signifikum' : r === 'P' ? 'phonetikum' : r === 'K' ? 'komponente' : 'beides';
}

/** Stroke indices from their ranges: „0-2 5“ is [0, 1, 2, 5]. */
export function strokesOf(text: string | null | undefined): number[] {
	if (!text) return [];
	const out: number[] = [];
	for (const span of text.split(' ')) {
		const [a, b] = span.split('-');
		for (let k = Number(a); k <= Number(b ?? a); k++) out.push(k);
	}
	return out;
}

/** The reverse of `strokesOf`: the indices in order, as ranges. */
export function rangesOf(strokes: number[]): string | undefined {
	const ks = [...new Set(strokes)].sort((a, b) => a - b);
	const spans: [number, number][] = [];
	for (const k of ks) {
		const last = spans.at(-1);
		if (last && k === last[1] + 1) last[1] = k;
		else spans.push([k, k]);
	}
	return spans.length ? spans.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(' ') : undefined;
}

/** The glyphs of a text, one code point each. */
export function glyphs(text: string): string[] {
	return [...text];
}

const hollow = (v: unknown): boolean =>
	v === undefined ||
	v === false ||
	(Array.isArray(v) && v.length === 0) ||
	(typeof v === 'object' && v !== null && !Array.isArray(v) && Object.keys(v).length === 0);

function part(p: Part): Part {
	const out: Record<string, unknown> = {};
	for (const key of PART_KEYS) {
		let v: unknown = p[key];
		if (key === 'char') v = p.char || null;
		else if (key === 'role') v = p.role;
		else if (key === 'at') v = typeof v === 'string' ? v : undefined;
		else if (key === 'trad' && p.trad) {
			const t: Trad = {};
			if (p.trad.at !== undefined) t.at = p.trad.at;
			if (p.trad.as) t.as = p.trad.as;
			if (p.trad.strokes) t.strokes = p.trad.strokes;
			out.trad = t;
			continue;
		} else if (key === 'in' && p.in) {
			v = Object.fromEntries(Object.entries(p.in).map(([g, ks]) => [g, ks || null]));
		} else if (v === '') v = undefined;
		if (key === 'char' || !hollow(v)) out[key] = v;
	}
	return out as unknown as Part;
}

/**
 * A block as the file writes it: its keys in the file's order, and nothing that says nothing.
 * Two blocks say the same where their tidy forms are the same text.
 */
export function tidy(b: Block): Block {
	const out: Record<string, unknown> = { char: b.char };
	if (b.patch?.length) out.patch = b.patch.map(([a, z]) => [a, z]);
	if (b.glosses && Object.keys(b.glosses).length) out.glosses = { ...b.glosses };
	if (b.readings?.length) out.readings = b.readings.map(([a, z]) => [a, z]);
	if (b.kind) {
		if (typeof b.kind === 'string') out.kind = b.kind;
		else if (b.kind.long) out.kind = b.kind.short ? { long: b.kind.long, short: b.kind.short } : { long: b.kind.long };
	}
	if (b.loan) {
		const loan: Loan = { phonetic: !!b.loan.phonetic };
		if (b.loan.certain === false) loan.certain = false;
		if (b.loan.pinyin?.length) loan.pinyin = [...b.loan.pinyin];
		if (b.loan.meaning) loan.meaning = b.loan.meaning;
		if (b.loan.later) loan.later = b.loan.later;
		out.loan = loan;
	}
	if (b.picture?.meaning) {
		out.picture =
			b.picture.certain === false ? { certain: false, meaning: b.picture.meaning } : { meaning: b.picture.meaning };
	}
	out.parts = b.parts.map(part);
	return out as unknown as Block;
}

/** Whether two blocks say the same. */
export function same(a: Block, b: Block): boolean {
	return JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));
}

/** The text of a block as `entries.json` lays it out: one key to a line, one part to a line. */
export function dump(rank: number, b: Block): string {
	const t = tidy(b) as unknown as Record<string, unknown>;
	const lines = ENTRY_KEYS.filter((k) => k in t).map((k) =>
		k === 'parts' && b.parts.length
			? `"parts": [\n${(t.parts as Part[]).map((p) => '    ' + inline(p)).join(',\n')}]`
			: `${JSON.stringify(k)}: ${inline(t[k])}`
	);
	return `"${rank}": {${lines.join(',\n  ')}}`;
}

/** JSON on one line, spaced as Python's `json.dumps` spaces it. */
export function inline(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`;
	if (typeof value === 'object' && value !== null) {
		return `{${Object.entries(value)
			.map(([k, v]) => `${JSON.stringify(k)}: ${inline(v)}`)
			.join(', ')}}`;
	}
	return JSON.stringify(value);
}

export interface Mark {
	start: number;
	end: number;
	printed: string;
	patch: number;
}

export interface Patched {
	text: string;
	marks: Mark[];
	failed: number[];
}

/**
 * Guder's prose with the patches applied in turn, each where it matches once. `marks` are the
 * spans the patches wrote, and `failed` the patches that match nowhere or more than once.
 */
export function patched(printed: string, patch: [string, string][] | undefined): Patched {
	let text = printed;
	let marks: Mark[] = [];
	const failed: number[] = [];
	(patch ?? []).forEach(([wrong, right], n) => {
		if (!wrong || text.split(wrong).length !== 2) {
			failed.push(n);
			return;
		}
		const at = text.indexOf(wrong);
		const shift = right.length - wrong.length;
		marks = marks
			.filter((m) => m.end <= at || m.start >= at + wrong.length)
			.map((m) => (m.start >= at + wrong.length ? { ...m, start: m.start + shift, end: m.end + shift } : m));
		marks.push({ start: at, end: at + right.length, printed: wrong, patch: n });
		text = text.slice(0, at) + right + text.slice(at + wrong.length);
	});
	const lead = text.length - text.trimStart().length;
	return {
		text: text.trim(),
		marks: marks.map((m) => ({ ...m, start: m.start - lead, end: m.end - lead })).sort((a, b) => a.start - b.start),
		failed
	};
}

/**
 * A patch that turns the span `start..end` of `text` into `right`, wide enough to match once:
 * the span grows by the letters around it until no other place of the text reads the same.
 */
export function patchFor(text: string, start: number, end: number, right: string): [string, string] {
	let a = start;
	let z = end;
	while (text.split(text.slice(a, z)).length !== 2 || a === z) {
		if (a === 0 && z === text.length) break;
		if (a > 0) a--;
		if (z < text.length) z++;
	}
	return [text.slice(a, z), text.slice(a, start) + right + text.slice(end, z)];
}

/** The pieces of a quote, cut where an … leaves words out. */
export function pieces(evidence: string | undefined): string[] {
	return (evidence ?? '').split(/\s*…\s*/).filter(Boolean);
}

/** Whether a quote stands in the prose character for character, piece by piece. */
export function quoted(evidence: string | undefined, text: string): boolean {
	const qs = pieces(evidence);
	return qs.length > 0 && qs.every((q) => text.includes(q));
}

/** The main and the second type of „會意+形聲“. */
export function types(kind: string): [string, string | undefined] {
	const [main, also] = kind.split('+');
	return [main ?? '', also];
}

/**
 * Mark a part that Guder does not name, as its glyph and its evidence tell: it is `visible`
 * where its glyph is not in the prose, and `extra` where it is, but no words speak of the part.
 */
export function attribute(p: Part, text: string): void {
	delete p.extra;
	delete p.visible;
	if (!p.char) return;
	if (!text.includes(p.char)) p.visible = true;
	else if (!p.evidence) p.extra = true;
}

/** Where a part sits in today's glyph or in the traditional one, as paths, undefined nowhere. */
export function placeIn(p: Part, glyph: 'today' | 'long'): string | undefined {
	const own = p.form === 'traditionell' ? 'long' : 'today';
	if (glyph === own) return p.at;
	if (glyph === 'today' || !p.trad || p.trad.at === null) return undefined;
	return p.trad.at ?? p.at;
}

/**
 * Put a part to a place of a glyph it stands in, as `placeIn` tells it. In the traditional glyph
 * a part of today's follows its place there while both are the same.
 */
export function setPlace(p: Part, glyph: 'today' | 'long', at: string | undefined): void {
	const own = p.form === 'traditionell' ? 'long' : 'today';
	if (glyph === own) {
		if (at === undefined) delete p.at;
		else p.at = at;
	} else if (glyph === 'today' || !p.trad) {
		throw new Error(`${p.char} does not stand in this glyph`);
	} else if (at === p.at) delete p.trad.at;
	else p.trad.at = at ?? null;
}
