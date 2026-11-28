#!/usr/bin/env node
/**
 * Fixed-viewpoint screenshots for the blind visual-critic loop.
 *
 *   pnpm shots --out <abs dir outside repo> [--build] [--round N] [--url http://localhost:3000]
 *              [--quick] [--only <id substring>] [--no-video]
 *
 * Writes <out>/round-NN/{shots,sheets,frames,critic}/ plus manifest.json with stable viewpoint ids
 * ("pt-d-dark" = locale-size-scheme). Exits 1 when any page logs a console error, a hydration
 * error, an uncaught exception or an HTTP response >= 400.
 */
import { chromium } from 'playwright-core';
import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  BLOCKED_HOSTS,
  BROWSER_LOCALE,
  LOCALE_PATH,
  parseArgs,
  resolveOutDir,
  serve,
  stubThirdParties
} from './lib/server.mjs';

const args = parseArgs(process.argv.slice(2));
const OUT = resolveOutDir(args.out ?? process.env.SHOTS_OUT);
const ROUND = String(args.round ?? '0').padStart(2, '0');
const DIR = path.join(OUT, `round-${ROUND}`);

const SIZES = {
  m: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  t: { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  d: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  w: { viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1 }
};

const MATRIX = [
  ...['m', 't', 'd', 'w'].flatMap((size) =>
    ['light', 'dark'].map((scheme) => ({ locale: 'pt', size, scheme }))
  ),
  ...['en', 'es'].flatMap((locale) => ['m', 'd'].map((size) => ({ locale, size, scheme: 'light' }))),
  { locale: 'pt', size: 'm', scheme: 'light', reduced: true },
  { locale: 'pt', size: 'd', scheme: 'dark', reduced: true }
].map((vp) => ({ ...vp, id: `${vp.locale}-${vp.size}-${vp.scheme}${vp.reduced ? '-rm' : ''}` }));

const QUICK = new Set(['pt-m-light', 'pt-m-dark', 'pt-d-light', 'pt-d-dark']);
const EXTRAS = {
  headerDetail: new Set(['pt-m-light', 'pt-m-dark', 'pt-d-light', 'pt-d-dark']),
  focus: new Set(['pt-d-light', 'pt-d-dark']),
  form: new Set(['pt-m-light', 'pt-d-dark']),
  video: new Set(['pt-m-light', 'pt-d-dark'])
};

// Fixed overlays (header, floating buttons) would cover section crops.
const HIDE_FIXED = 'header, .fixed, [data-floating] { visibility: hidden !important; }';
const HYDRATION = /#418|#423|#425|hydrat/i;

function contextOptions(vp, overrides = {}) {
  return {
    ...SIZES[vp.size],
    colorScheme: vp.scheme,
    reducedMotion: vp.reduced ? 'reduce' : 'no-preference',
    locale: BROWSER_LOCALE[vp.locale],
    timezoneId: 'America/Sao_Paulo',
    ...overrides
  };
}

function watchErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    const url = msg.location()?.url ?? '';
    if (BLOCKED_HOSTS.test(url)) return;
    if (msg.type() === 'error' || HYDRATION.test(msg.text())) {
      errors.push({ kind: `console.${msg.type()}`, text: msg.text().slice(0, 500), url });
    }
  });
  page.on('pageerror', (err) => errors.push({ kind: 'pageerror', text: String(err).slice(0, 500) }));
  page.on('requestfailed', (req) => {
    const text = req.failure()?.errorText ?? '';
    // Aborted prefetches are routine; only real failures count.
    if (BLOCKED_HOSTS.test(req.url()) || text.includes('ERR_ABORTED')) return;
    errors.push({ kind: 'requestfailed', text, url: req.url() });
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !BLOCKED_HOSTS.test(res.url())) {
      errors.push({ kind: `http.${res.status()}`, url: res.url() });
    }
  });
  return errors;
}

const scrollTo = (page, top) =>
  page.evaluate((t) => window.scrollTo({ top: t, behavior: 'instant' }), top);

/** Fonts loaded, every scroll-triggered element visited once, back at the top. */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.evaluate(async () => {
    const step = Math.max(200, Math.round(window.innerHeight * 0.6));
    const max = document.documentElement.scrollHeight;
    for (let y = 0; y < max; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(1500);
}

/** What a visitor sees: viewport frames stepping 90% of the viewport height. */
async function captureFrames(page, dir) {
  const { height } = page.viewportSize();
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round(height * 0.9);
  const frames = [];
  for (let i = 0, y = 0; ; i++, y += step) {
    const top = Math.min(y, Math.max(0, total - height));
    await scrollTo(page, top);
    await page.waitForTimeout(700);
    const file = path.join(dir, `frame-${String(i).padStart(2, '0')}.png`);
    await page.screenshot({ path: file, scale: 'css', animations: 'disabled' });
    frames.push(file);
    if (top >= total - height) break;
  }
  await scrollTo(page, 0);
  return frames;
}

async function captureSections(page, dir) {
  const out = {};
  const ids = await page.$$eval('main section[id]', (els) => els.map((el) => el.id));
  for (const id of ids) {
    const file = path.join(dir, `section-${id}.png`);
    await page
      .locator(`section[id="${id}"]`)
      .first()
      .screenshot({ path: file, scale: 'css', animations: 'disabled', style: HIDE_FIXED });
    out[id] = file;
  }
  for (const tag of ['header', 'footer']) {
    const loc = page.locator(tag).first();
    if (!(await loc.count())) continue;
    const file = path.join(dir, `${tag}.png`);
    await loc.screenshot({ path: file, scale: 'css', animations: 'disabled' });
    out[tag] = file;
  }
  return out;
}

async function captureFocus(page, dir, count = 12) {
  await scrollTo(page, 0);
  const files = [];
  for (let i = 0; i < count; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(200);
    const box = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    if (!box) continue;
    const vs = page.viewportSize();
    const pad = 24;
    const x = Math.max(0, box.x - pad);
    const y = Math.max(0, box.y - pad);
    const width = Math.min(box.w + pad * 2, vs.width - x);
    const height = Math.min(box.h + pad * 2, vs.height - y);
    if (width < 4 || height < 4) continue;
    const file = path.join(dir, `focus-${String(i).padStart(2, '0')}.png`);
    await page.screenshot({ path: file, clip: { x, y, width, height }, scale: 'device' });
    files.push(file);
  }
  return files;
}

async function captureForm(page, dir) {
  const form = page.locator('#contact form').first();
  if (!(await form.count())) return {};
  const submit = page.locator('#contact button[type="submit"]').first();
  await form.scrollIntoViewIfNeeded();
  await submit.click();
  await page.waitForTimeout(400);
  const formError = path.join(dir, 'form-error.png');
  await page
    .locator('#contact')
    .first()
    .screenshot({ path: formError, scale: 'css', animations: 'disabled', style: HIDE_FIXED });
  await page.fill('#contact input[name="name"]', 'Ana Souza');
  await page.fill('#contact input[name="email"]', 'ana@example.com');
  await page.fill(
    '#contact textarea[name="message"]',
    'Precisamos conciliar os pagamentos PIX com o ERP sem planilhas manuais.'
  );
  await submit.click();
  await page.waitForTimeout(1500);
  const formSuccess = path.join(dir, 'form-success.png');
  await page.screenshot({ path: formSuccess, scale: 'css', animations: 'disabled' });
  return { formError, formSuccess };
}

/** The hero console is timer-driven: a fake clock makes t0 and t+6s deterministic. */
async function captureConsole(context, url, dir) {
  const page = await context.newPage();
  await page.clock.install({ time: new Date('2026-11-27T15:00:00Z') });
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const loc = page.locator('[data-console]').first();
  if (!(await loc.count())) {
    await page.close();
    return {};
  }
  const t0 = path.join(dir, 'console-t0.png');
  await loc.screenshot({ path: t0, scale: 'device', animations: 'disabled' });
  await page.clock.runFor(6000);
  await page.waitForTimeout(700); // CSS transitions run on real time
  const t6 = path.join(dir, 'console-t6.png');
  await loc.screenshot({ path: t6, scale: 'device', animations: 'disabled' });
  await page.close();
  return { consoleT0: t0, consoleT6: t6 };
}

async function captureHeaderDetail(browser, vp, url, dir) {
  const context = await browser.newContext(contextOptions(vp, { deviceScaleFactor: 3 }));
  await stubThirdParties(context);
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForTimeout(1200);
  const file = path.join(dir, 'header@3.png');
  await page.locator('header').first().screenshot({ path: file, scale: 'device', animations: 'disabled' });
  await context.close();
  return file;
}

function ffmpeg(ffArgs) {
  return spawnSync('ffmpeg', ['-hide_banner', '-y', ...ffArgs], { encoding: 'utf8' });
}

/** Frames → contact sheets (`tile`), one sheet per `cols×rows` frames. */
function tile(framesDir, out, { cols, rows, width }) {
  ffmpeg(['-framerate', '8', '-i', path.join(framesDir, 'f-%04d.jpg'), '-vf', `scale=${width}:-1,tile=${cols}x${rows}`, out]);
}

/**
 * Motion review frames. Instead of a wall-clock video (the WSL host clock jumps, which pads
 * recordings with frozen frames), frames are sampled with screenshots in page time:
 *  - load: as many frames as possible during the first 1.6 s (hero entrance);
 *  - console: a burst right after a new console row is inserted;
 *  - overview: a scripted scroll in 120 px steps, holding ~1.5 s (6 frames) at each section top.
 */
async function captureMotion(browser, vp, url, framesRoot, sheetsDir) {
  const context = await browser.newContext(contextOptions(vp));
  await stubThirdParties(context);
  const page = await context.newPage();
  const dirs = Object.fromEntries(
    await Promise.all(
      ['load', 'console', 'overview'].map(async (name) => {
        const dir = path.join(framesRoot, vp.id, name);
        await fs.rm(dir, { recursive: true, force: true });
        await fs.mkdir(dir, { recursive: true });
        return [name, dir];
      })
    )
  );
  const counters = { load: 0, console: 0, overview: 0 };
  const shot = (name) =>
    page.screenshot({
      path: path.join(dirs[name], `f-${String(counters[name]++).padStart(4, '0')}.jpg`),
      type: 'jpeg',
      quality: 70,
      scale: 'css'
    });

  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForSelector('h1');
  const t0 = performance.now();
  while (performance.now() - t0 < 1600) await shot('load');

  const fresh = await page
    .waitForSelector('[data-console] li[data-fresh]', { timeout: 9000 })
    .then(() => true)
    .catch(() => false);
  if (fresh) {
    const t1 = performance.now();
    while (performance.now() - t1 < 900) await shot('console');
  }

  const holds = await page.$$eval('[data-shot-hold], main section[id]', (els) =>
    [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().top + window.scrollY)))].sort((a, b) => a - b)
  );
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  let y = 0;
  let hold = 0;
  while (y < max) {
    y = Math.min(max, y + 120);
    await scrollTo(page, y);
    await page.waitForTimeout(60);
    await shot('overview');
    while (hold < holds.length && holds[hold] <= y) {
      for (let k = 0; k < 6; k++) {
        await page.waitForTimeout(250);
        await shot('overview');
      }
      hold++;
    }
  }
  await context.close();

  // Drop sheets of an earlier run so a shorter sequence leaves no stale pages behind.
  for (const name of readdirSync(sheetsDir)) {
    if (name.startsWith(`${vp.id}-`)) rmSync(path.join(sheetsDir, name));
  }
  tile(dirs.load, path.join(sheetsDir, `${vp.id}-burst-load-%02d.png`), { cols: 5, rows: 5, width: 480 });
  if (fresh) tile(dirs.console, path.join(sheetsDir, `${vp.id}-burst-console-%02d.png`), { cols: 5, rows: 4, width: 480 });
  tile(dirs.overview, path.join(sheetsDir, `${vp.id}-overview-%02d.png`), { cols: 6, rows: 6, width: 360 });
  const sheets = readdirSync(sheetsDir)
    .filter((name) => name.startsWith(`${vp.id}-`))
    .map((name) => path.join(sheetsDir, name))
    .sort();

  // Scene-change scores over the scroll frames flag abrupt changes for the motion critic.
  const scd = ffmpeg(['-framerate', '8', '-i', path.join(dirs.overview, 'f-%04d.jpg'), '-vf', 'scdet=threshold=6', '-f', 'null', '-']);
  const pops = [...(scd.stderr ?? '').matchAll(/lavfi\.scd\.score:\s*([\d.]+),\s*lavfi\.scd\.time:\s*([\d.]+)/g)].map(
    (m) => ({ score: Number(m[1]), frame: Math.round(Number(m[2]) * 8) })
  );
  return { frames: framesRoot, sheets, pops, counts: counters };
}

async function captureViewpoint(browser, vp, base) {
  const url = base + LOCALE_PATH[vp.locale];
  const dir = path.join(DIR, 'shots', vp.id);
  await fs.mkdir(dir, { recursive: true });

  const context = await browser.newContext(contextOptions(vp));
  await stubThirdParties(context);
  const page = await context.newPage();
  const errors = watchErrors(page);
  await page.goto(url, { waitUntil: 'load' });
  await settle(page);

  const entry = { ...vp, url, viewport: SIZES[vp.size].viewport, errors };
  entry.frames = await captureFrames(page, dir);
  entry.sections = await captureSections(page, dir);
  // Disclosure menus (the small-screen nav) get an "open" still.
  const menuButton = page.locator('header [data-menu-trigger]').first();
  if ((await menuButton.count()) && (await menuButton.isVisible())) {
    await scrollTo(page, 0);
    await menuButton.click();
    await page.waitForTimeout(300);
    entry.menuOpen = path.join(dir, 'menu-open.png');
    await page.screenshot({ path: entry.menuOpen, scale: 'css', animations: 'disabled' });
    await page.keyboard.press('Escape');
  }
  // Popover menus (the language switcher) get an "open" still.
  const localeButton = page.locator('header [aria-haspopup="menu"]').first();
  if ((await localeButton.count()) && (await localeButton.isVisible())) {
    await scrollTo(page, 0);
    await localeButton.click();
    await page.waitForTimeout(300);
    entry.localeMenuOpen = path.join(dir, 'locale-menu-open.png');
    await page.screenshot({ path: entry.localeMenuOpen, scale: 'css', animations: 'disabled' });
    await page.keyboard.press('Escape');
  }
  if (EXTRAS.focus.has(vp.id)) entry.focus = await captureFocus(page, dir);
  if (EXTRAS.form.has(vp.id)) Object.assign(entry, await captureForm(page, dir));
  Object.assign(entry, await captureConsole(context, url, dir));
  await context.close();

  if (EXTRAS.headerDetail.has(vp.id)) entry.headerDetail = await captureHeaderDetail(browser, vp, url, dir);
  if (EXTRAS.video.has(vp.id) && !args['no-video']) {
    const framesRoot = path.join(DIR, 'frames');
    const sheetsDir = path.join(DIR, 'sheets');
    await fs.mkdir(sheetsDir, { recursive: true });
    entry.motion = await captureMotion(browser, vp, url, framesRoot, sheetsDir);
  }

  // Critic copies stay <= 1600 px wide.
  if (SIZES[vp.size].viewport.width > 1600) {
    const criticDir = path.join(DIR, 'critic', vp.id);
    await fs.mkdir(criticDir, { recursive: true });
    entry.criticFrames = entry.frames.map((frame) => {
      const target = path.join(criticDir, path.basename(frame));
      ffmpeg(['-i', frame, '-vf', 'scale=1600:-1', target]);
      return target;
    });
  }
  return entry;
}

async function main() {
  await fs.mkdir(DIR, { recursive: true });
  const server = await serve(args);
  // Fractional glyph advances like Mac/Windows/Android (Linux headless snaps them to whole pixels).
  const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
  const viewpoints = MATRIX.filter((vp) => {
    if (args.quick && !QUICK.has(vp.id)) return false;
    if (typeof args.only === 'string' && !vp.id.includes(args.only)) return false;
    return true;
  });

  const manifest = { round: ROUND, createdAt: new Date().toISOString(), base: server.base, viewpoints: [] };
  try {
    for (const vp of viewpoints) {
      const started = performance.now();
      const entry = await captureViewpoint(browser, vp, server.base);
      manifest.viewpoints.push(entry);
      const flag = entry.errors.length ? ` — ${entry.errors.length} error(s)` : '';
      console.log(`✓ ${vp.id} (${((performance.now() - started) / 1000).toFixed(1)}s)${flag}`);
    }
    // Social share images, as crawlers fetch them.
    manifest.shareImages = {};
    await fs.mkdir(path.join(DIR, 'shots', 'share'), { recursive: true });
    for (const locale of Object.keys(LOCALE_PATH)) {
      const res = await fetch(`${server.base}/${locale}/opengraph-image`);
      if (!res.ok) continue;
      const file = path.join(DIR, 'shots', 'share', `${locale}.png`);
      await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
      manifest.shareImages[locale] = file;
    }
  } finally {
    await browser.close();
    server.stop();
  }

  // Paths relative to the round dir keep the manifest portable for critics.
  const rel = (value) =>
    typeof value === 'string' && value.startsWith(DIR) ? path.relative(DIR, value) : value;
  const portable = JSON.parse(JSON.stringify(manifest, (_key, value) => rel(value)));
  await fs.writeFile(path.join(DIR, 'manifest.json'), JSON.stringify(portable, null, 2));

  const errors = manifest.viewpoints.flatMap((vp) => vp.errors.map((err) => ({ id: vp.id, ...err })));
  console.log(`\nRound ${ROUND}: ${manifest.viewpoints.length} viewpoints → ${DIR}`);
  if (errors.length) {
    console.log(`✗ ${errors.length} page error(s):`);
    for (const err of errors) console.log(`  [${err.id}] ${err.kind} ${err.text ?? ''} ${err.url ?? ''}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
