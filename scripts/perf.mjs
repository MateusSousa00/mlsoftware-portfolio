#!/usr/bin/env node
/**
 * Lab performance probe for the critic loop. Numbers are relative (WSL2 has no GPU):
 * compare rounds against a baseline rather than reading them as field data.
 *
 *   pnpm perf --out <abs dir outside repo> [--build] [--url ...] [--runs 3] [--label name]
 *             [--baseline <perf json>] [--gate]
 *
 * Windows per run: page load, 10 s idle at the top (hero console streaming), 10 s scrolling
 * through #solutions. Reports the median of N cold runs per profile.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, resolveOutDir, serve, stubThirdParties } from './lib/server.mjs';

const args = parseArgs(process.argv.slice(2));
const OUT = resolveOutDir(args.out ?? process.env.SHOTS_OUT);
const RUNS = Number(args.runs ?? 3);
const LABEL = typeof args.label === 'string' ? args.label : 'current';

const PROFILES = {
  mobile: {
    context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    cpu: 4,
    network: { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
    gate: { lcp: 2500 }
  },
  desktop: {
    context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
    cpu: 1,
    network: null,
    gate: { lcp: 1200 }
  }
};
const GATE = { cls: 0.05, streamShifts: 0, streamLongTasks: 0, slowFrameRatio: 0.01 };

// Runs before any page script: buffered observers + a rAF sampler toggled per window.
function instrument() {
  const perf = { lcp: 0, cls: 0, shifts: [], longtasks: [], loafs: [], frames: [], sampling: false };
  window.__perf = perf;
  const observe = (type, onEntry) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(onEntry)).observe({ type, buffered: true });
    } catch {
      // entry type unsupported
    }
  };
  observe('largest-contentful-paint', (e) => (perf.lcp = e.startTime));
  observe('layout-shift', (e) => {
    if (e.hadRecentInput) return;
    perf.cls += e.value;
    perf.shifts.push({ t: e.startTime, v: e.value });
  });
  observe('longtask', (e) => perf.longtasks.push({ t: e.startTime, d: e.duration }));
  observe('long-animation-frame', (e) => perf.loafs.push({ t: e.startTime, d: e.duration, b: e.blockingDuration }));
  let last = 0;
  const tick = (t) => {
    if (perf.sampling && last) perf.frames.push(t - last);
    last = t;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** Collects what happened since `t0` (page time) while the rAF sampler was on. */
async function windowStats(page, t0) {
  return page.evaluate((start) => {
    const p = window.__perf;
    p.sampling = false;
    const shifts = p.shifts.filter((s) => s.t >= start);
    const longtasks = p.longtasks.filter((l) => l.t >= start);
    const frames = p.frames.splice(0);
    const slow = frames.filter((d) => d > 25).length;
    return {
      shifts: shifts.length,
      cls: shifts.reduce((sum, s) => sum + s.v, 0),
      longTasks: longtasks.length,
      longTaskMax: longtasks.reduce((max, l) => Math.max(max, l.d), 0),
      frames: frames.length,
      slowFrameRatio: frames.length ? slow / frames.length : 0
    };
  }, t0);
}

async function startWindow(page) {
  return page.evaluate(() => {
    window.__perf.frames.length = 0;
    window.__perf.sampling = true;
    return performance.now();
  });
}

async function run(browser, base, profile) {
  const context = await browser.newContext({ ...profile.context, colorScheme: 'light', locale: 'pt-BR' });
  await stubThirdParties(context);
  await context.addInitScript(instrument);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  if (profile.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  if (profile.network) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, ...profile.network });
  }

  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  const load = await page.evaluate(() => {
    const p = window.__perf;
    const tbt = p.longtasks.reduce((sum, l) => sum + Math.max(0, l.d - 50), 0);
    return { lcp: p.lcp, cls: p.cls, tbt, longTasks: p.longtasks.length };
  });

  // Idle at the top: the hero console keeps streaming; nothing else may move or block.
  let t0 = await startWindow(page);
  await page.waitForTimeout(10_000);
  const stream = await windowStats(page, t0);

  // Scroll through the solutions story.
  const top = await page.evaluate(() => {
    const el = document.querySelector('#solutions');
    return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : 0;
  });
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
  await page.waitForTimeout(500);
  t0 = await startWindow(page);
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    await page.evaluate(() => window.scrollBy({ top: 40, behavior: 'instant' }));
    await page.waitForTimeout(40);
  }
  const scroll = await windowStats(page, t0);
  await context.close();
  return { load, stream, scroll };
}

function summarize(runs) {
  const pick = (fn) => median(runs.map(fn));
  return {
    lcp: pick((r) => r.load.lcp),
    cls: pick((r) => r.load.cls),
    tbt: pick((r) => r.load.tbt),
    streamShifts: pick((r) => r.stream.shifts),
    streamLongTasks: pick((r) => r.stream.longTasks),
    streamSlowFrameRatio: pick((r) => r.stream.slowFrameRatio),
    scrollLongTasks: pick((r) => r.scroll.longTasks),
    scrollLongTaskMax: pick((r) => r.scroll.longTaskMax),
    scrollSlowFrameRatio: pick((r) => r.scroll.slowFrameRatio)
  };
}

function gateFailures(name, s) {
  const fails = [];
  const g = PROFILES[name].gate;
  if (s.lcp > g.lcp) fails.push(`LCP ${s.lcp.toFixed(0)} ms > ${g.lcp}`);
  if (s.cls > GATE.cls) fails.push(`CLS ${s.cls.toFixed(3)} > ${GATE.cls}`);
  if (s.streamShifts > GATE.streamShifts) fails.push(`${s.streamShifts} layout shift(s) while streaming`);
  if (s.streamLongTasks > GATE.streamLongTasks) fails.push(`${s.streamLongTasks} long task(s) while streaming`);
  if (s.streamSlowFrameRatio > GATE.slowFrameRatio)
    fails.push(`${(s.streamSlowFrameRatio * 100).toFixed(1)}% slow frames while streaming`);
  return fails;
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const server = await serve(args);
  // Fractional glyph advances like Mac/Windows/Android (Linux headless snaps them to whole pixels).
  const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
  const result = { label: LABEL, createdAt: new Date().toISOString(), runs: RUNS, profiles: {} };
  try {
    for (const [name, profile] of Object.entries(PROFILES)) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) runs.push(await run(browser, server.base, profile));
      result.profiles[name] = { median: summarize(runs), runs };
    }
  } finally {
    await browser.close();
    server.stop();
  }

  const file = path.join(OUT, `perf-${LABEL}.json`);
  await fs.writeFile(file, JSON.stringify(result, null, 2));

  const baseline =
    typeof args.baseline === 'string' ? JSON.parse(await fs.readFile(args.baseline, 'utf8')) : null;
  let failed = false;
  for (const [name, { median: s }] of Object.entries(result.profiles)) {
    const b = baseline?.profiles?.[name]?.median;
    const fmt = (key, digits = 0) => {
      const now = s[key].toFixed(digits);
      return b ? `${now} (was ${b[key].toFixed(digits)})` : now;
    };
    console.log(`\n${name}`);
    console.log(`  LCP ${fmt('lcp')} ms · CLS ${fmt('cls', 3)} · TBT ${fmt('tbt')} ms`);
    console.log(
      `  streaming: shifts ${fmt('streamShifts')} · long tasks ${fmt('streamLongTasks')} · slow frames ${fmt('streamSlowFrameRatio', 3)}`
    );
    console.log(
      `  scrolling: long tasks ${fmt('scrollLongTasks')} (max ${fmt('scrollLongTaskMax')} ms) · slow frames ${fmt('scrollSlowFrameRatio', 3)}`
    );
    const fails = gateFailures(name, s);
    if (fails.length) console.log(`  gate: ✗ ${fails.join('; ')}`);
    else console.log('  gate: ✓');
    if (fails.length) failed = true;
  }
  console.log(`\n→ ${file}`);
  if (args.gate && failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
