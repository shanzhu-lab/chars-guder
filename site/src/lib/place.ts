/** A rectangle in the unit square of a glyph: left, top, width, height. */
export type Rect = [x: number, y: number, w: number, h: number];

export interface Step {
	op: string;
	index: number;
}

const FULL: Rect = [0, 0, 1, 1];
const halves = (n: number, down: boolean): Rect[] =>
	Array.from({ length: n }, (_, i) => (down ? [0, i / n, 1, 1 / n] : [i / n, 0, 1 / n, 1]) as Rect);
const around = (inner: Rect): Rect[] => [FULL, inner];

/**
 * The parts of each operator of an Ideographic Description Sequence, as rectangles of the
 * square it divides. An operator that sets one part around another has the whole square
 * first and the room inside second.
 */
export const OPERATORS: Record<string, Rect[]> = {
	'⿰': halves(2, false),
	'⿱': halves(2, true),
	'⿲': halves(3, false),
	'⿳': halves(3, true),
	'⿴': around([0.25, 0.25, 0.5, 0.5]),
	'⿵': around([0.25, 0.3, 0.5, 0.7]),
	'⿶': around([0.25, 0, 0.5, 0.7]),
	'⿷': around([0.3, 0.25, 0.7, 0.5]),
	'⿼': around([0, 0.25, 0.7, 0.5]),
	'⿸': around([0.3, 0.3, 0.7, 0.7]),
	'⿹': around([0, 0.3, 0.7, 0.7]),
	'⿺': around([0.3, 0, 0.7, 0.7]),
	'⿽': around([0, 0, 0.7, 0.7]),
	'⿻': [FULL, FULL],
	'㇯': [FULL, FULL],
	'⿾': [FULL],
	'⿿': [FULL]
};

const SURROUNDS = '⿴⿵⿶⿷⿼⿸⿹⿺⿽';

/** The steps of a path: „⿱0⿰1“ is the right half of the top half. */
export function steps(path: string): Step[] {
	const cs = [...path];
	const out: Step[] = [];
	for (let i = 0; i + 1 < cs.length; i += 2) out.push({ op: cs[i]!, index: Number(cs[i + 1]) });
	return out;
}

/** The path of some steps. */
export function pathOf(ss: Step[]): string {
	return ss.map((s) => s.op + s.index).join('');
}

const within = (outer: Rect, inner: Rect): Rect => [
	outer[0] + inner[0] * outer[2],
	outer[1] + inner[1] * outer[3],
	inner[2] * outer[2],
	inner[3] * outer[3]
];

/** The rectangle a path leads to, in the unit square. */
export function rectOf(path: string): Rect {
	return steps(path).reduce<Rect>((r, s) => within(r, OPERATORS[s.op]?.[s.index] ?? FULL), FULL);
}

/**
 * The outline of the place a path leads to, as an SVG path in a square of `size`: its
 * rectangle, without the room inside where its last step is the part that surrounds.
 */
export function shapeOf(path: string, size: number): string {
	const box = ([x, y, w, h]: Rect) => `M${x * size} ${y * size}h${w * size}v${h * size}h${-w * size}Z`;
	const ss = steps(path);
	const last = ss.at(-1);
	const rect = rectOf(path);
	if (last && last.index === 0 && SURROUNDS.includes(last.op)) {
		return box(rect) + box(within(rectOf(pathOf(ss.slice(0, -1))), OPERATORS[last.op]![1]!));
	}
	return box(rect);
}

/**
 * Every place the given paths know of: the paths themselves, the places they pass through,
 * and the other parts of each operator on the way, the larger ones first.
 */
export function places(paths: string[]): string[] {
	const out = new Set<string>();
	for (const path of paths) {
		const ss = steps(path);
		for (let n = 1; n <= ss.length; n++) {
			const { op } = ss[n - 1]!;
			const before = pathOf(ss.slice(0, n - 1));
			(OPERATORS[op] ?? []).forEach((_, index) => out.add(before + op + index));
		}
	}
	return [...out].sort((a, b) => steps(a).length - steps(b).length || a.localeCompare(b));
}

/** The paths of an `at`: „⿱0 ⿱1⿲0“ is two, „“ the whole glyph, undefined nowhere. */
export function pathsOf(at: string | undefined): string[] {
	return at === undefined ? [] : at.split(' ');
}
