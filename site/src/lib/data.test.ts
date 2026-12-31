import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { check } from './check';
import { changes } from './diff';
import { attribute, dump, patched, placeIn, same, setPlace, tidy, type Entry, type Part } from './model';
import { correctionOf, fileOf, fromFragment, parse, toFragment } from './submit';
import { platesOf, toggleStroke } from './view';

const data = join(import.meta.dirname, '../../static/data/entries');
const file = join(import.meta.dirname, '../../../entries.json');
const built = existsSync(data);
const entries: Entry[] = built
	? readdirSync(data).map((name) => JSON.parse(readFileSync(join(data, name), 'utf-8')) as Entry)
	: [];

describe.skipIf(!built)('every entry of the data', () => {
	it('is all there', () => {
		expect(entries.length).toBeGreaterThan(2000);
	});

	it('is tidy as the file has it', () => {
		for (const e of entries) expect(JSON.stringify(tidy(e.block)), `Nr.${e.rank}`).toBe(JSON.stringify(e.block));
	});

	it('has the digest the builder gives it', () => {
		for (const e of entries) {
			const digest = createHash('sha256')
				.update(JSON.stringify(tidy(e.block)))
				.digest('hex')
				.slice(0, 16);
			expect(digest, `Nr.${e.rank}`).toBe(e.base);
		}
	});

	it('checks as it does in the build', () => {
		for (const e of entries) expect(check(e, e.block), `Nr.${e.rank}`).toEqual([]);
	});

	it('is laid out as the file lays it out', () => {
		const text = readFileSync(file, 'utf-8');
		for (const e of entries) expect(text.includes(dump(e.rank, e.block)), `Nr.${e.rank}`).toBe(true);
	});

	it('patches without a miss', () => {
		for (const e of entries) expect(patched(e.printed, e.block.patch).failed, `Nr.${e.rank}`).toEqual([]);
	});

	it('marks the parts Guder does not name as the site does', () => {
		for (const e of entries) {
			const text = patched(e.printed, e.block.patch).text;
			for (const p of e.block.parts) {
				if (p.visible && text.includes(p.char!)) continue;
				const marked = { ...p };
				attribute(marked, text);
				expect([marked.extra, marked.visible], `Nr.${e.rank} ${p.char}`).toEqual([p.extra, p.visible]);
			}
		}
	});

	it('keeps every place that is put where it is', () => {
		for (const e of entries) {
			for (const p of e.block.parts) {
				const ofLong = p.form === 'traditionell';
				for (const glyph of ['today', 'long'] as const) {
					if (glyph === 'today' ? ofLong : !ofLong && !p.trad) continue;
					const put = structuredClone(p);
					setPlace(put, glyph, placeIn(p, glyph));
					expect(put, `Nr.${e.rank} ${p.char} ${glyph}`).toEqual(p);
				}
			}
		}
	});

	it('has the strokes it had where one is taken and given back', () => {
		for (const e of entries) {
			for (const plate of platesOf(e, e.block)) {
				for (const p of e.block.parts) {
					const [k] = plate.strokes(p);
					if (k === undefined) continue;
					const put = structuredClone(p);
					toggleStroke(plate, put, k);
					expect(plate.strokes(put), `Nr.${e.rank} ${p.char} ${plate.glyph}`).not.toContain(k);
					toggleStroke(plate, put, k);
					expect(put, `Nr.${e.rank} ${p.char} ${plate.glyph}`).toEqual(p);
				}
			}
		}
	});

	it('survives the way through a correction', () => {
		for (const e of entries.slice(0, 200)) {
			const c = correctionOf(e, e.block);
			expect(same(fromFragment(toFragment(c))!.block, e.block)).toBe(true);
			expect(parse(`Guten Tag,\n\n${fileOf(c)}`)).toEqual(c);
			expect(changes(e.block, c.block)).toEqual([]);
		}
	});
});

describe('the place of a part', () => {
	const today = (more: Partial<Part> = {}): Part => ({ char: '口', role: 'K', at: '⿰0', ...more });

	it('in the traditional glyph is that of today where nothing else is said', () => {
		expect(placeIn(today(), 'long')).toBeUndefined();
		expect(placeIn(today({ trad: {} }), 'long')).toBe('⿰0');
		expect(placeIn(today({ trad: { at: '⿱0' } }), 'long')).toBe('⿱0');
		expect(placeIn(today({ trad: { at: null } }), 'long')).toBeUndefined();
	});

	it('follows today in the traditional glyph while both are the same', () => {
		const p = today({ trad: {} });
		setPlace(p, 'long', '⿱1');
		expect(p.trad).toEqual({ at: '⿱1' });
		setPlace(p, 'long', '⿰0');
		expect(p.trad).toEqual({});
	});

	it('is nowhere a part does not stand', () => {
		expect(() => setPlace(today(), 'long', '⿱0')).toThrow();
		expect(() => setPlace(today({ form: 'traditionell' }), 'today', '⿱0')).toThrow();
	});

	it('is given up in the traditional glyph without its strokes there', () => {
		const p = today({ trad: { strokes: '0-2' } });
		setPlace(p, 'long', undefined);
		expect(p.trad).toEqual({ at: null, strokes: '0-2' });
	});

	it('is in the traditional glyph alone for a part of that alone', () => {
		const p = today({ form: 'traditionell' });
		expect(placeIn(p, 'today')).toBeUndefined();
		expect(placeIn(p, 'long')).toBe('⿰0');
		setPlace(p, 'long', '⿱0');
		expect(p.at).toBe('⿱0');
		expect(p.trad).toBeUndefined();
	});
});
