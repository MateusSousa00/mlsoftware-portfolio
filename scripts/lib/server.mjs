// Shared helpers for the review scripts (shots, perf): CLI args, output dir guard,
// production build and a throwaway `next start` server.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** `--flag value` and bare `--flag` (true). */
export function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
}

/** Review output never lands in the repo: screenshots and videos are large and disposable. */
export function resolveOutDir(out) {
  if (!out || out === true) {
    throw new Error('Missing --out <absolute dir outside the repo> (or SHOTS_OUT).');
  }
  const abs = path.resolve(out);
  const rel = path.relative(ROOT, abs);
  const inside = rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  if (inside) throw new Error(`--out must be outside the repo: ${abs}`);
  return abs;
}

// Review builds inline stand-in contact links (NEXT_PUBLIC_* are baked at build time), so the
// WhatsApp/scheduling buttons render and never point at a relative placeholder.
const REVIEW_ENV = {
  NEXT_PUBLIC_WHATSAPP_NUMBER: 'https://wa.me/5511900000000',
  NEXT_PUBLIC_CALENDIFY_URL: 'https://example.com/agenda'
};

export function build() {
  const result = spawnSync('pnpm', ['build'], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ...REVIEW_ENV }
  });
  if (result.status !== 0) throw new Error('pnpm build failed');
}

/** Starts `next start` on `port` and resolves once `/` answers 200. */
export async function startServer(port) {
  const base = `http://localhost:${port}`;
  const inUse = await fetch(`${base}/`).then(
    () => true,
    () => false
  );
  if (inUse) throw new Error(`Port ${port} is already serving something; stop it or pass --port.`);

  const bin = path.join(ROOT, 'node_modules', '.bin', 'next');
  // Own process group, so stopping also takes down any worker `next start` forks.
  const child = spawn(bin, ['start', '-p', String(port)], {
    cwd: ROOT,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NODE_ENV: 'production' }
  });
  const stop = () => {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      // already gone
    }
  };
  process.once('exit', stop);
  let log = '';
  child.stdout.on('data', (chunk) => (log += chunk));
  child.stderr.on('data', (chunk) => (log += chunk));

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`next start exited early:\n${log}`);
    try {
      const res = await fetch(`${base}/`);
      if (res.ok) return { base, stop, log: () => log };
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  stop();
  throw new Error(`next start did not answer within 60s:\n${log}`);
}

/** Resolves the server to use: an external --url, or build (optional) + local start. */
export async function serve(args) {
  if (typeof args.url === 'string') return { base: args.url.replace(/\/$/, ''), stop: () => {} };
  if (args.build) build();
  return startServer(Number(args.port ?? 3100));
}

/** Third-party beacons are stubbed so review runs never hit analytics or ads. */
export const BLOCKED_HOSTS =
  /google-analytics\.com|googletagmanager\.com|connect\.facebook\.net|facebook\.com\/tr|doubleclick\.net/;

export async function stubThirdParties(context) {
  await context.route(BLOCKED_HOSTS, (route) =>
    route.fulfill({
      status: 200,
      contentType: route.request().resourceType() === 'script' ? 'application/javascript' : 'text/plain',
      body: ''
    })
  );
  // The contact form must never reach Formspree from a review run.
  await context.route('**/api/contact', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
  );
}

export const LOCALE_PATH = { pt: '/', en: '/en', es: '/es' };
export const BROWSER_LOCALE = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' };
