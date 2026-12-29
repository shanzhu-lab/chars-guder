import { ENTRY_KEYS, inline, PART_KEYS, tidy, type Block, type Part } from './model';

/**
 * One thing a correction changes. `part` is the part as it is named on the page, null for
 * the entry itself. `field` is a key of the entry or of a part, or `added`, `removed` and
 * `order` for the parts as a whole. `from` and `to` are the values as text, null for none.
 */
export interface Change {
	part: string | null;
	field: string;
	from: string | null;
	to: string | null;
}

/** How a part is named: its glyph, or the meaning Guder gives it. */
export function nameOf(p: Part): string {
	return p.char ?? (p.meaning ? `„${p.meaning}“` : '∅');
}

const text = (v: unknown): string | null => (v === undefined ? null : typeof v === 'string' ? v : inline(v));
const key = (p: Part) => JSON.stringify([p.char, p.char === null ? p.meaning : null, p.parent ?? null]);

/**
 * Which part of `after` each part of `before` became: the same glyph first, then what is
 * left in the order it stands, where as many are left on both sides.
 */
export function pairs(before: Part[], after: Part[]): [number | null, number | null][] {
	const to = new Map<number, number>();
	const taken = new Set<number>();
	before.forEach((p, i) => {
		const j = after.findIndex((q, j) => !taken.has(j) && key(q) === key(p));
		if (j >= 0) {
			to.set(i, j);
			taken.add(j);
		}
	});
	const lostBefore = before.map((_, i) => i).filter((i) => !to.has(i));
	const lostAfter = after.map((_, j) => j).filter((j) => !taken.has(j));
	if (lostBefore.length === lostAfter.length) {
		lostBefore.forEach((i, n) => {
			to.set(i, lostAfter[n]!);
			taken.add(lostAfter[n]!);
		});
	}
	return [
		...before.map((_, i): [number | null, number | null] => [i, to.get(i) ?? null]),
		...after
			.map((_, j) => j)
			.filter((j) => !taken.has(j))
			.map((j): [null, number] => [null, j])
	];
}

/** Everything that differs between two blocks of one entry, field by field. */
export function changes(before: Block, after: Block): Change[] {
	const a = tidy(before) as unknown as Record<string, unknown>;
	const b = tidy(after) as unknown as Record<string, unknown>;
	const out: Change[] = [];
	for (const k of ENTRY_KEYS) {
		if (k === 'parts' || k === 'char') continue;
		if (k === 'patch') {
			const was = (a.patch ?? []) as [string, string][];
			const is = (b.patch ?? []) as [string, string][];
			const same = (x: [string, string], y: [string, string]) => x[0] === y[0] && x[1] === y[1];
			for (const p of was)
				if (!is.some((q) => same(p, q))) out.push({ part: null, field: k, from: `${p[0]} → ${p[1]}`, to: null });
			for (const p of is)
				if (!was.some((q) => same(p, q))) out.push({ part: null, field: k, from: null, to: `${p[0]} → ${p[1]}` });
			continue;
		}
		if (text(a[k]) !== text(b[k])) out.push({ part: null, field: k, from: text(a[k]), to: text(b[k]) });
	}
	const was = a.parts as Part[];
	const is = b.parts as Part[];
	const paired = pairs(was, is);
	for (const [i, j] of paired) {
		if (i === null) out.push({ part: nameOf(is[j!]!), field: 'added', from: null, to: inline(is[j!]) });
		else if (j === null) out.push({ part: nameOf(was[i]!), field: 'removed', from: inline(was[i]), to: null });
		else {
			const p = was[i] as unknown as Record<string, unknown>;
			const q = is[j] as unknown as Record<string, unknown>;
			for (const k of PART_KEYS) {
				if (text(p[k]) !== text(q[k])) out.push({ part: nameOf(is[j]!), field: k, from: text(p[k]), to: text(q[k]) });
			}
		}
	}
	const kept = paired.filter(([i, j]) => i !== null && j !== null).map(([, j]) => j!);
	if (kept.some((j, n) => n > 0 && j < kept[n - 1]!)) {
		out.push({ part: null, field: 'order', from: was.map(nameOf).join(' '), to: is.map(nameOf).join(' ') });
	}
	return out;
}
