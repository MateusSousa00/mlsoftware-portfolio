#!/usr/bin/env node
/**
 * Keeps src/messages/{pt,en,es}.json in sync: same keys, same value types, same array lengths.
 * Warns when a hero-console event is too long to fit one row (38 characters).
 *
 *   pnpm check:i18n
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from './lib/server.mjs';

const LOCALES = ['pt', 'en', 'es'];
const REFERENCE = 'pt';
const MAX_EVENT = 38;

function flatten(value, prefix = '', out = new Map()) {
  if (Array.isArray(value)) {
    out.set(prefix, `array(${value.length})`);
    value.forEach((item, i) => flatten(item, `${prefix}[${i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, out);
  } else {
    out.set(prefix, typeof value);
  }
  return out;
}

async function main() {
  const catalogs = {};
  for (const locale of LOCALES) {
    const file = path.join(ROOT, 'src/messages', `${locale}.json`);
    catalogs[locale] = JSON.parse(await fs.readFile(file, 'utf8'));
  }

  const ref = flatten(catalogs[REFERENCE]);
  let problems = 0;
  for (const locale of LOCALES.filter((l) => l !== REFERENCE)) {
    const other = flatten(catalogs[locale]);
    for (const [key, type] of ref) {
      if (!other.has(key)) {
        console.log(`✗ ${locale}: missing ${key}`);
        problems++;
      } else if (other.get(key) !== type) {
        console.log(`✗ ${locale}: ${key} is ${other.get(key)}, ${REFERENCE} has ${type}`);
        problems++;
      }
    }
    for (const key of other.keys()) {
      if (!ref.has(key)) {
        console.log(`✗ ${locale}: extra key ${key} (not in ${REFERENCE})`);
        problems++;
      }
    }
  }

  for (const locale of LOCALES) {
    const events = catalogs[locale]?.console?.events ?? {};
    for (const [id, text] of Object.entries(events)) {
      const plain = String(text).replace(/<\/?[a-z]+>/g, '');
      if (plain.length > MAX_EVENT) {
        console.log(`⚠ ${locale}: console.events.${id} has ${plain.length} chars (max ${MAX_EVENT}): "${plain}"`);
      }
    }
  }

  if (problems) {
    console.log(`\n${problems} problem(s) across catalogs.`);
    process.exitCode = 1;
  } else {
    console.log(`✓ ${LOCALES.join('/')} in sync (${ref.size} entries).`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
