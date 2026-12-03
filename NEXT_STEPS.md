# Next steps — mlsoftware.com.br at 100%

State on 2026-11-28: the redesign (brand identity + "Console vivo") is on `feat/brand-identity`
(PR1) and `feat/console-vivo` (PR2, branched from PR1). Both pass `pnpm lint` and `pnpm build`.
Lab performance: mobile LCP ≈ 0.77 s, CLS 0, no long tasks. JS for the home route is 44 KB gzip
smaller than before the redesign.

Each item below is a task. Tag: **[owner]** needs a person, **[dev]** needs a code change.

## 1. Ship it

- [ ] **[owner]** Open the PRs on GitHub: `feat/brand-identity` → `lp` (the mlsoftware.com.br
      branch), then `feat/console-vivo` → `lp` after it merges (or one PR from `feat/console-vivo`,
      which already contains PR1).
- [ ] **[owner]** Check the Vercel preview of the PR on a real phone (iOS Safari + Android Chrome):
      hero console, areas section (cards drift in on scroll), contact form (block cursor, send).
- [ ] **[owner]** Merge and deploy. After deploy, confirm that `mlsoftware.tech` still 301-redirects
      to `mlsoftware.com.br`.

## 2. Environment variables (Vercel → Project → Settings → Environment Variables)

The repo's `.env` holds the public values. Vercel needs the same values for Production and Preview.

- [ ] **[owner]** `FORMSPREE_URL=https://formspree.io/f/mwpopgda`
- [ ] **[owner]** `NEXT_PUBLIC_WHATSAPP_NUMBER=+5511934213081` (a number is fine; the site builds
      the `wa.me` link).
- [ ] **[owner]** `NEXT_PUBLIC_CALENDIFY_URL`: create a scheduling link (Calendly, Cal.com, Google
      Calendar booking page) and set it. Until then every "Agendar conversa" button scrolls to the
      contact form.
- [ ] **[owner]** `GA_ID`: create a Google Analytics 4 property and use its `G-XXXXXXXXXX` ID.
- [ ] **[owner]** `FB_PIXEL_ID`: create a Meta Pixel (Events Manager) and set its ID.
- [ ] **[owner/dev]** `GTM_ID`: not wired in the code. Decide between GA4 only (enough today) and
      Google Tag Manager. If GTM, wire `GoogleTagManager` from `@next/third-parties` in
      `src/app/layout.tsx`.
- [ ] **[owner]** Send a real test message through the form after deploy. Confirm it reaches the
      Formspree inbox and that the Formspree notification goes to contact@mlsoftware.tech.

## 3. Tracking and conversion

- [ ] **[dev]** Once GA4 and the Pixel are live, check the events in their debug views. Clicks are
      tagged `data-track="schedule"` and `data-track="whatsapp:<hero|contact|menu|footer|floating-button>"`
      (`src/components/shared/ClickTracking.tsx`); the form fires the Pixel `Lead` on success.
- [ ] **[owner]** Mark "schedule", "whatsapp" and "form submit" as conversions in GA4.
- [ ] **[owner]** Consent: if ads or remarketing are used, add a cookie/consent banner (LGPD) and
      gate GA and the Pixel behind it. **[dev]** implements it once the policy is chosen.

## 4. Search and sharing

- [ ] **[dev]** Add `src/app/robots.ts` and `src/app/sitemap.ts` (pt `/`, `/en`, `/es`, with
      `alternates.languages` for hreflang).
- [ ] **[dev]** Add `Organization` JSON-LD (name, URL, logo `public/brand/ml-mark-color-on-light.svg`,
      e-mail, CNPJ) in the locale layout.
- [ ] **[owner]** Register the domain in Google Search Console and submit the sitemap.
- [ ] **[owner]** Run the share previews after deploy: Facebook Sharing Debugger and LinkedIn Post
      Inspector, for `/`, `/en` and `/es`.

## 5. Content the owner should confirm

- [ ] **[owner]** Results in the areas section ("120 notas fiscais por minuto", "5 a 10 minutos de
      revisão manual", Pix volume "seis dígitos em reais"): confirm every number is accurate and
      allowed to be public.
- [ ] **[owner]** Scheduling copy: once the scheduling link exists, check that "Agendar conversa"
      matches what the tool shows (length of the call, video or phone).
- [ ] **[owner]** Optional: an address or city line in the footer next to the CNPJ, if wanted.
- [ ] **[owner]** Optional: more cases. The page lists two anonymized projects, and each area's
      result stands alone (no case link); a new case needs what was built and 1–2 verifiable results.

## 6. Performance and quality follow-ups (not blocking)

- [ ] **[dev]** Pages render on every request because the root layout calls `getLocale()`. Moving
      `<html>` into `[locale]/layout.tsx` with `setRequestLocale` makes them static (better TTFB).
- [ ] **[dev]** After the first week live, read the real Core Web Vitals in Vercel Speed Insights
      (or the CrUX report) and compare with the lab numbers above.
- [ ] **[dev]** Accessibility pass on a real screen reader (VoiceOver on iPhone, NVDA on Windows):
      the console, the areas scene and the contact form.
- [ ] **[dev]** Review tooling lives in `scripts/` (`pnpm shots`, `pnpm perf`, `pnpm size`,
      `pnpm check:i18n`). Use it before future visual changes. Don't run `pnpm build` while
      `pnpm dev` is running: both write `.next/` and the dev server will serve stale files (fix:
      stop dev, `rm -rf .next/dev`, start again).

## Brand files

SVG logos (lockup, mark, wordmark × colour/mono × light/dark backgrounds) and the 512 px app icon
are in `public/brand/` (served at `https://mlsoftware.com.br/brand/...`). The site draws the logo
from `src/components/brand/logo-geometry.ts`; edit by regenerating, not by hand.
