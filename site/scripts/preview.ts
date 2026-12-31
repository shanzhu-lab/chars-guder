/**
 * Take a picture of each correction beside its entry as it is.
 *
 *     node scripts/preview.ts SITE CORRECTIONS OUT
 *
 * SITE is the built site, CORRECTIONS the folder of the corrections, and OUT gets one
 * `<name>.png` per `<name>.json`, with `links.json`, the address of each on the site.
 * The pictures are taken by the headless Chromium that `CHROME` names.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { promisify } from 'node:util';

const BASE = '/chars-guder/';
const WIDTH = 1180;
const TYPES: Record<string, string> = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.json': 'application/json'
};

const [site, corrections, out] = process.argv.slice(2);
const chrome = process.env.CHROME;
if (!site || !corrections || !out) throw new Error('usage: preview.ts SITE CORRECTIONS OUT');
if (!chrome) throw new Error('CHROME names no Chromium to take the pictures with');

const server = createServer((request, response) => {
	const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
	const file = join(site, normalize(path.startsWith(BASE) ? path.slice(BASE.length) : path) || 'index.html');
	const found = existsSync(file) && statSync(file).isFile() ? file : join(site, 'index.html');
	response.writeHead(200, { 'Content-Type': TYPES[extname(found)] ?? 'application/octet-stream' });
	response.end(readFileSync(found));
});
await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

const profile = mkdtempSync(join(tmpdir(), 'preview-'));
const launch = promisify(execFile);
const run = async (...flags: string[]) =>
	(
		await launch(
			chrome,
			[
				'--headless',
				'--no-sandbox',
				'--disable-gpu',
				'--hide-scrollbars',
				'--virtual-time-budget=10000',
				`--user-data-dir=${profile}`,
				...flags
			],
			{ encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024, timeout: 60_000 }
		)
	).stdout;

mkdirSync(out, { recursive: true });
const links: Record<string, string> = {};
try {
	for (const name of readdirSync(corrections)
		.filter((n) => n.endsWith('.json'))
		.sort()) {
		const correction = JSON.parse(readFileSync(join(corrections, name), 'utf-8')) as { entry: number };
		const fragment = 'c=' + Buffer.from(JSON.stringify(correction), 'utf-8').toString('base64url');
		const url = `${origin}${BASE}?render#${fragment}`;
		const height = /data-ready="(\d+)"/.exec(await run(`--window-size=${WIDTH},900`, '--dump-dom', url))?.[1];
		if (!height) throw new Error(`${name}: the site did not show the correction`);
		const picture = join(out, name.replace(/\.json$/, '.png'));
		await run(`--window-size=${WIDTH},${height}`, '--force-device-scale-factor=2', `--screenshot=${picture}`, url);
		links[name] = `${BASE}${correction.entry}#${fragment}`;
		console.log(`${picture} <- ${name}`);
	}
} finally {
	server.close();
}
writeFileSync(join(out, 'links.json'), JSON.stringify(links, null, 1) + '\n');
