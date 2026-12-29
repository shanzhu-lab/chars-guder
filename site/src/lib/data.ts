import type { Entry } from './model';

/** The list of the entries, with the credits of the data. */
export interface Index {
	source: string;
	fetched: string;
	author: string;
	license: string;
	strokes: string;
	entries: Row[];
}

/** One entry of the list: its Nr., glyph, traditional glyph, readings and first gloss. */
export type Row = [rank: number, char: string, traditional: string | null, pinyin: string[], gloss: string | null];

const root = `${import.meta.env.BASE_URL}data/`;
const cache = new Map<string, Promise<unknown>>();

function get<T>(path: string): Promise<T | null> {
	let loading = cache.get(path) as Promise<T | null> | undefined;
	if (!loading) {
		loading = fetch(root + path).then((r) =>
			r.ok && r.headers.get('content-type')?.includes('json') ? (r.json() as Promise<T>) : null
		);
		cache.set(path, loading);
	}
	return loading;
}

/** The list of the entries. */
export async function loadIndex(): Promise<Index> {
	const index = await get<Index>('index.json');
	if (!index) throw new Error('index.json is missing');
	return index;
}

/** The entry of a Nr., null where Guder has none. */
export function loadEntry(rank: number): Promise<Entry | null> {
	return get<Entry>(`entries/${rank}.json`);
}

/** The outlines of a glyph's strokes, in their square of 1024, null where there are none. */
export function loadGlyph(glyph: string): Promise<string[] | null> {
	return get<string[]>(`glyphs/${glyph.codePointAt(0)!.toString(16)}.json`);
}
