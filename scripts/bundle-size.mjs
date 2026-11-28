#!/usr/bin/env node
/**
 * First-load JS per route, read from the build's diagnostics (Next 16.2 no longer prints it),
 * plus total CSS. Run after `pnpm build`.
 *
 *   pnpm size [--save <file.json>] [--baseline <file.json>] [--gate]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT, parseArgs } from './lib/server.mjs';

const args = parseArgs(process.argv.slice(2));

async function sizes(files) {
  let raw = 0;
  let gzip = 0;
  let brotli = 0;
  for (const file of files) {
    const buf = await fs.readFile(path.join(ROOT, file));
    raw += buf.length;
    gzip += zlib.gzipSync(buf, { level: 9 }).length;
    brotli += zlib.brotliCompressSync(buf).length;
  }
  return { raw, gzip, brotli };
}

async function cssFiles(dir) {
  const out = [];
  for (const entry of await fs.readdir(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await cssFiles(rel)));
    else if (entry.name.endsWith('.css')) out.push(rel);
  }
  return out;
}

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

async function main() {
  const stats = JSON.parse(
    await fs.readFile(path.join(ROOT, '.next/diagnostics/route-bundle-stats.json'), 'utf8')
  );
  const result = { createdAt: new Date().toISOString(), routes: {}, css: null };
  for (const route of stats) result.routes[route.route] = await sizes(route.firstLoadChunkPaths);
  result.css = await sizes(await cssFiles('.next/static'));

  const baseline =
    typeof args.baseline === 'string' ? JSON.parse(await fs.readFile(args.baseline, 'utf8')) : null;
  let grew = false;
  const rows = [...Object.entries(result.routes), ['(all css)', result.css]];
  for (const [name, s] of rows) {
    const before = name === '(all css)' ? baseline?.css : baseline?.routes?.[name];
    const delta = before ? ` (${s.gzip - before.gzip >= 0 ? '+' : ''}${kb(s.gzip - before.gzip)} gzip)` : '';
    if (before && s.gzip > before.gzip) grew = true;
    console.log(`${name.padEnd(28)} raw ${kb(s.raw).padStart(10)} · gzip ${kb(s.gzip).padStart(9)} · br ${kb(s.brotli).padStart(9)}${delta}`);
  }
  if (typeof args.save === 'string') {
    await fs.writeFile(args.save, JSON.stringify(result, null, 2));
    console.log(`→ ${args.save}`);
  }
  if (args.gate && grew) {
    console.log('✗ bundle grew against the baseline');
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
