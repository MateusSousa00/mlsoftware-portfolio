# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

Company landing page for **M&L Software** (software house) at **mlsoftware.com.br** — a Next.js 16
(App Router) site with internationalization, dark mode, and a contact funnel. Deployed on Vercel.
`mlsoftware.tech` 301-redirects to `mlsoftware.com.br` via a host rule in `next.config.mjs`.

Content rules: company/team voice only (never first-person singular), never name current clients
or banking providers, never invent metrics.

## Commands

The project pins Node via `.tool-versions` (asdf). Use the project's Node when running scripts.

```bash
pnpm install       # install dependencies (pnpm via corepack: `corepack enable pnpm`)
pnpm dev           # dev server with Turbopack (http://localhost:3000)
pnpm build         # production build (runs TypeScript typecheck)
pnpm start         # serve the production build
pnpm lint          # ESLint (flat config via eslint.config.mjs)
```

There is no test suite. Treat `pnpm build` and `pnpm lint` as the verification gates —
both must pass before considering a change done.

Visual review tooling (dev-only; outputs must live outside the repo):

```bash
pnpm shots --out <dir> [--build] [--round N] [--quick]   # fixed-viewpoint screenshots + motion frame sheets
pnpm perf  --out <dir> [--baseline <perf json>]          # lab LCP/CLS/long tasks/frame pacing (relative numbers)
pnpm size  [--save f.json] [--baseline f.json]           # first-load JS per route (after a build)
pnpm check:i18n                                          # pt/en/es catalogs in sync
```

`playwright-core` is pinned to an exact version so it reuses the locally cached Chromium; review builds
inject stand-in `NEXT_PUBLIC_*` contact links (see `scripts/lib/server.mjs`).

## Architecture

- **Framework:** Next.js 16 App Router (`src/app`). React 19.
- **Styling:** Tailwind CSS v4 (configured through `@tailwindcss/postcss` in `postcss.config.mjs`;
  no `autoprefixer` — Tailwind v4 handles it). Global styles and design tokens in `src/app/globals.css`.
  `cn()` helper in `src/lib/utils.ts` (clsx + tailwind-merge).
- **Brand:** palette from the logo — paper `#F4F4F2`, graphite `#0F1513`, ink `#0F1312`, one green `#0FA14B`.
  The UI is monochrome; green is a signal only (`text-signal` for green text at AA; `text-brand`/`fill-brand`
  for glyphs, dots, the logo's L and small graphics — 3:1 non-text). The logo is inline SVG: `<Logo variant="lockup|mark|wordmark">`
  in `src/components/brand/` (geometry in `logo-geometry.ts`, generated — do not hand-edit). Icons:
  `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`, `manifest.ts`, `public/icons/*`; per-locale share
  images from `src/app/[locale]/opengraph-image.tsx` (static Archivo TTFs in `src/assets/fonts/`).
- **Type:** one family, two faces — Archivo variable for text (`font-sans`) and a static Archivo Expanded
  ExtraBold for headings (`font-display`), both via `next/font` in `src/app/layout.tsx`.
- **i18n:** `next-intl` v4. Locales are `pt`, `en`, `es` (default `pt`, `localePrefix: 'as-needed'`:
  pt at `/`, others at `/en`, `/es`; `localeDetection` off). The single source of truth
  for routing/locales is `src/i18n/routing.ts` (`defineRouting`). Related files:
  - `src/i18n/request.ts` — per-request message loading (wired via `createNextIntlPlugin()` in `next.config.mjs`).
  - `src/i18n/navigation.ts` — locale-aware `Link`, `redirect`, `usePathname`, `useRouter`.
  - `src/proxy.ts` — locale routing middleware (Next 16 `proxy` convention, formerly `middleware.ts`).
  - Translation catalogs live in `src/messages/{en,es,pt}.json` — **keep all three in sync** when
    adding or changing keys.
- **Routing:** single home page `/[locale]`. Permanent redirects (old `/pt/*`, removed `/experience`
  pages, `.tech` host, old raster logos) live in `next.config.mjs` `redirects()`. The per-locale
  `/{locale}/opengraph-image` routes are excluded from both the `/pt/*` redirect and the proxy matcher.
- **Theming:** `next-themes` via `src/providers/ThemeProvider.tsx`, `defaultTheme="system"`. Prefer
  CSS-only theme variants (`dark:`) so nothing reads the theme during render (see `ThemeToggle.tsx`).
  A component that must read `resolvedTheme` while rendering needs a mount-gate (`useState(false)` +
  `setMounted(true)` in an effect, with `// eslint-disable-next-line react-hooks/set-state-in-effect`).
- **Components:** `src/components/home/*` (page sections, server components), `src/components/shared/*`
  (contact form, WhatsApp button, click tracking, Facebook Pixel), `src/components/ui/button.tsx`
  (`buttonVariants` via cva — the one button system), `src/components/icons.tsx` (the site's glyph set;
  no icon library), plus `Header`, `Footer`, `MobileMenu` (full-height sheet below `lg`), `LocaleMenu`
  (custom language popover — never a native `<select>`) and `ThemeToggle`.
  Page: Hero → Pillars (4 areas) → Packages (comparison table) → Projects (cases) → Process → Contact.
- **Signature — the console:** the hero's `src/components/console/` is a scripted operations log
  (`console-data.ts`: fixed events/intervals so SSR and hydration match; `ConsoleStream.tsx` streams
  rows with transform/opacity only; a processing row shows its `console.pending.*` wording, then the
  `console.events.*` one; pauses on list hover/offscreen/hidden tab/the pause button, starts paused with
  reduced motion). The contact form (`shared/ContactForm.tsx`) reuses the same console frame (mono only
  for prompt labels and typed text; a blinking `.prompt-cursor` sits in the active empty field — Nome
  by default, then whichever field was focused last). Everything it shows is labelled
  "Simulação".
- **Pillars scene:** on `lg` the four areas are a pinned scene (`Pillars.tsx` markup + `PillarStory.tsx`
  driver + `.story-*` CSS in `globals.css`): text and specimen stay fixed side by side while scroll
  progress swaps the step, replays its specimen (`specimens/Specimens.tsx`, beats via `.beat` + `--t`)
  and fills the progress rail. One shared card frame (`.story-frame`, with "Simulação") and one controls
  row (`.story-controls`: rail + replay, on the card's bottom line) never fade — only step text and
  specimen contents swap, outgoing cleared before incoming. Below `lg` the pairs stack, each specimen card
  drifts into place with scroll (`animation-timeline: view()`, parallax against the text) and builds once
  on entry.
- **Motion policy:** only the hero entrance, the console, the pillar scene/specimens (incl. the mobile
  scroll drift), the form's prompt cursor, popovers and responses to user actions move. No section fade-ups. Every effect has a reduced-motion variant; the
  hero headline is the LCP element and must never start transparent (`.enter-lead`).
- **Contact form:** `src/app/api/contact/route.ts` proxies submissions to Formspree (`FORMSPREE_URL`).
  Conversion clicks are tracked by `data-track="schedule" | "whatsapp:<source>"` (`ClickTracking.tsx`).
- **Analytics:** Google Analytics / Google Tag (`@next/third-parties`) and a Facebook Pixel component.

## Environment variables

See `.env.template`. Set these in `.env.local` for local dev:

- `FORMSPREE_URL` — Formspree endpoint for the contact form (server-side, required for the form to work).
- `NEXT_PUBLIC_WHATSAPP_NUMBER` — WhatsApp number for the floating chat button.
- `NEXT_PUBLIC_CALENDIFY_URL` — scheduling link.
- `GA_ID` / `GTM_ID` — Google Analytics / Tag Manager IDs.
- `FB_PIXEL_ID` — Facebook Pixel ID.

`NEXT_PUBLIC_*` vars are exposed to the browser; the rest are server-only.

## Conventions

- Path alias `@/*` maps to `src/*` (see `tsconfig.json`).
- TypeScript is `strict`. Prefer typed props and avoid `any`.
- Prettier config in `.prettierrc`. ESLint extends `eslint-config-next` (core-web-vitals + typescript)
  as native flat configs in `eslint.config.mjs`.
- When adding UI strings, add the key to **all three** message catalogs.
