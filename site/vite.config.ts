import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Gives every entry its own address, `<Nr>`, on a host that serves files only:
 * the page is written once more as `<Nr>.html` for each entry of the built data.
 */
function entryPages(): Plugin {
	let out = 'dist';
	return {
		name: 'entry-pages',
		apply: 'build',
		configResolved(config) {
			out = config.build.outDir;
		},
		closeBundle() {
			const index = JSON.parse(readFileSync('static/data/index.json', 'utf-8')) as { entries: [number][] };
			for (const [rank] of index.entries) copyFileSync(join(out, 'index.html'), join(out, `${rank}.html`));
		}
	};
}

export default defineConfig({
	base: process.env.BASE_PATH ?? '/chars-guder/',
	publicDir: 'static',
	plugins: [svelte(), entryPages()],
	test: { include: ['src/**/*.test.ts'] }
});
