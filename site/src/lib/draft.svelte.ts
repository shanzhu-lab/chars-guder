import { check } from './check';
import { changes } from './diff';
import { patched, same, tidy, type Block, type Entry } from './model';

const copy = (block: Block): Block => JSON.parse(JSON.stringify(block)) as Block;
const keyOf = (rank: number) => `chars-guder:draft:${rank}`;

interface Stored {
	base: string;
	block: Block;
}

/**
 * One entry being corrected: its block as the reader has changed it, kept in the browser
 * until it is sent or reset. A draft of an entry that has changed since is dropped.
 */
export class Draft {
	readonly entry: Entry;
	block: Block = $state() as Block;

	readonly prose = $derived.by(() => patched(this.entry.printed, this.block.patch));
	readonly problems = $derived.by(() => check(this.entry, this.block));
	readonly changes = $derived.by(() => changes(this.entry.block, this.block));
	readonly changed = $derived.by(() => !same(this.entry.block, this.block));

	constructor(entry: Entry, from?: Block) {
		this.entry = entry;
		this.block = copy(from ?? read(entry)?.block ?? entry.block);
	}

	/** Keep the draft in the browser, or forget it where nothing is changed. */
	save(): void {
		try {
			if (this.changed) {
				const stored: Stored = { base: this.entry.base, block: tidy(this.block) };
				localStorage.setItem(keyOf(this.entry.rank), JSON.stringify(stored));
			} else localStorage.removeItem(keyOf(this.entry.rank));
		} catch {
			return;
		}
	}

	/** Back to the entry as it is. */
	reset(): void {
		this.block = copy(this.entry.block);
	}
}

function read(entry: Entry): Stored | null {
	try {
		const stored = JSON.parse(localStorage.getItem(keyOf(entry.rank)) ?? 'null') as Stored | null;
		return stored?.base === entry.base ? stored : null;
	} catch {
		return null;
	}
}
