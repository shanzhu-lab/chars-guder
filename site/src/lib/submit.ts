import { tidy, type Block, type Entry } from './model';

/** A correction of one entry, as `corrections/<name>.json` holds it. */
export interface Correction {
	correction: 1;
	entry: number;
	base: string;
	block: Block;
}

export const REPOSITORY = 'shanzhu-lab/chars-guder';
export const MAIL = 'gh@adrianhill.de';
/** The longest address GitHub is asked to take: above it the reader pastes the file's text. */
export const LONGEST_URL = 7000;

/** The correction that turns `entry` into `block`. */
export function correctionOf(entry: Entry, block: Block): Correction {
	return { correction: 1, entry: entry.rank, base: entry.base, block: tidy(block) };
}

/** The text of a correction's file. */
export function fileOf(c: Correction): string {
	return JSON.stringify(c) + '\n';
}

/** A name for the file of a correction, which no other correction has. */
export function nameOf(c: Correction, random: () => number = Math.random): string {
	const id = Array.from({ length: 6 }, () => Math.floor(random() * 16).toString(16)).join('');
	return `${c.entry}-${id}.json`;
}

/** The title of the commit and of the pull request of a correction. */
export function titleOf(c: Correction): string {
	return `fix(entries): correct Nr.${c.entry} ${c.block.char}`;
}

/**
 * The page of GitHub that proposes the correction's file, filled in. GitHub forks the
 * repository for a reader who cannot write to it and opens the pull request from the fork.
 * With `value` false the file's text is left out, for a correction too long for an address.
 */
export function githubUrl(c: Correction, name: string, description: string, value = true): string {
	const q = new URLSearchParams({ filename: `corrections/${name}` });
	if (value) q.set('value', fileOf(c));
	q.set('message', titleOf(c));
	q.set('description', description);
	return `https://github.com/${REPOSITORY}/new/main?${q}`;
}

/** A mail to the maintainer with the correction as its text. */
export function mailUrl(c: Correction, description: string): string {
	const q = new URLSearchParams({ subject: titleOf(c), body: `${description}\n\n${fileOf(c)}` });
	return `mailto:${MAIL}?${q.toString().replaceAll('+', '%20')}`;
}

const b64 = (bytes: Uint8Array) =>
	btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');

/** A correction as the fragment of an address, which `fromFragment` reads back. */
export function toFragment(c: Correction): string {
	return 'c=' + b64(new TextEncoder().encode(JSON.stringify(c)));
}

/** The correction in the fragment of an address, or null where it holds none that reads. */
export function fromFragment(fragment: string): Correction | null {
	const m = /^#?c=([\w-]+)$/.exec(fragment);
	if (!m) return null;
	try {
		const bytes = Uint8Array.from(atob(m[1]!.replaceAll('-', '+').replaceAll('_', '/')), (ch) => ch.charCodeAt(0));
		return parse(new TextDecoder().decode(bytes));
	} catch {
		return null;
	}
}

/** The correction a text holds, or null: the text of a file, or a mail that has one in it. */
export function parse(text: string): Correction | null {
	const start = text.indexOf('{"correction"');
	if (start < 0) return null;
	try {
		const c = JSON.parse(text.slice(start, text.lastIndexOf('}') + 1)) as Correction;
		const ok =
			c.correction === 1 &&
			Number.isInteger(c.entry) &&
			typeof c.base === 'string' &&
			typeof c.block?.char === 'string' &&
			Array.isArray(c.block.parts);
		return ok ? c : null;
	} catch {
		return null;
	}
}
