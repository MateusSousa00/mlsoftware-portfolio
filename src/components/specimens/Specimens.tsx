import type { CSSProperties, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { BlockedIcon, CheckIcon } from '@/components/icons';

/**
 * Specimens: small, honest vignettes of the systems behind each pillar. They render their
 * finished state; PillarStory replays the beats (elements with `.beat` and a `--t` delay).
 */

const beat = (ms: number) => ({ '--t': `${ms}ms` }) as CSSProperties;

function Frame({ title, children }: { title: string; children: ReactNode }) {
  const t = useTranslations('console');
  return (
    <div className="specimen-frame flex-1 overflow-hidden rounded-2xl border border-border bg-card text-sm">
      <div className="specimen-bar flex items-center justify-between border-b border-border px-4 py-3">
        <p className="font-semibold">{title}</p>
        <p className="specimen-honesty text-xs text-muted-foreground">{t('honesty')}</p>
      </div>
      <div className="px-4 py-4 sm:py-5">{children}</div>
    </div>
  );
}

/* Glyph + text pairs sit on the text's baseline (the glyph is centred on the line), so they line
   up with plain text in the same row. */
function Resolved({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <CheckIcon className="h-4 w-4 shrink-0 self-center text-brand" strokeWidth={2} />
      {children}
    </span>
  );
}

/** "Goes to a person": the console's flagged glyph (an attention mark). */
function FlagGlyph({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className}>
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 4.75v4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="11.1" r="0.95" fill="currentColor" />
    </svg>
  );
}

function ToReview({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <FlagGlyph className="h-4 w-4 shrink-0 self-center" />
      {children}
    </span>
  );
}

function Flagged({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
      <FlagGlyph className="h-3.5 w-3.5 shrink-0 self-center" />
      {children}
    </span>
  );
}

export function PaymentsSpecimen() {
  const t = useTranslations('pillars.specimens.payments');
  const amounts = t.raw('rows') as string[];
  const rows = [
    { amount: amounts[0], order: '#48213', matched: true, at: 120 },
    { amount: amounts[1], order: '#48217', matched: true, at: 340 },
    { amount: amounts[2], order: '—', matched: false, at: 560 }
  ];
  return (
    <Frame title={t('title')}>
      <table className="w-full">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="pb-2 font-medium">{t('pix')}</th>
            <th className="pb-2 font-medium">{t('order')}</th>
            <th className="pb-2 text-right font-medium">{t('status')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.order + row.amount} className="beat border-t border-border" style={beat(row.at)}>
              <td className="py-3 tabular-nums">{row.amount}</td>
              <td className="py-3 tabular-nums text-muted-foreground">{row.order}</td>
              <td className="py-3 text-right">
                {row.matched ? <Resolved>{t('matched')}</Resolved> : <Flagged>{t('review')}</Flagged>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p
        className="beat mt-2 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground"
        style={beat(820)}
      >
        <span>{t('footer')}</span>
        <span className="tabular-nums">14:32</span>
      </p>
    </Frame>
  );
}

export function DocumentsSpecimen() {
  const t = useTranslations('pillars.specimens.documents');
  const fields = [
    { label: t('cnpj'), value: '••.•••.678/0001-••', ok: true, at: 200 },
    { label: t('total'), value: t('totalValue'), ok: true, at: 380 },
    { label: t('due'), value: t('dueValue'), ok: false, at: 560 }
  ];
  return (
    <Frame title={t('title')}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,0.5fr)_minmax(0,1fr)]">
        {/* The document being read: a simplified invoice with a scan band passing over it. */}
        <div className="relative self-start overflow-hidden rounded-lg border border-border bg-background p-3.5">
          <span aria-hidden className="specimen-scan" />
          <p className="flex items-baseline justify-between text-xs">
            <span className="font-semibold">{t('doc')}</span>
            <span className="tabular-nums text-muted-foreground">3517</span>
          </p>
          <p className="mt-3 text-xs text-muted-foreground">{t('supplier')}</p>
          <div className="mt-1.5 h-2 w-4/5 rounded-full bg-muted" />
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-muted" />
            <div className="h-1.5 w-11/12 rounded-full bg-muted" />
            <div className="h-1.5 w-3/4 rounded-full bg-muted" />
            <div className="h-1.5 w-5/6 rounded-full bg-muted" />
          </div>
          <div className="mt-4 flex justify-end">
            <div className="h-2.5 w-1/3 rounded-full bg-foreground/15" />
          </div>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t('extracted')}</p>
          <dl className="mt-2">
            {fields.map((field) => (
              <div
                key={field.label}
                className="beat flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-border py-2.5"
                style={beat(field.at)}
              >
                <dt className="text-muted-foreground">{field.label}</dt>
                <dd className="ml-auto flex items-center gap-2 tabular-nums">
                  {field.value}
                  {field.ok ? (
                    <CheckIcon className="h-4 w-4 text-brand" strokeWidth={2} />
                  ) : (
                    <FlagGlyph className="h-4 w-4" />
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {/* What happened to the fields: two go straight to the ERP, one goes to a person. */}
          <div className="mt-1 space-y-2 border-t border-border pt-3">
            <p className="beat" style={beat(800)}>
              <Resolved>{t('sent')}</Resolved>
            </p>
            <p className="beat" style={beat(960)}>
              <ToReview>{t('dueReview')}</ToReview>
            </p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

export function WhatsAppSpecimen() {
  const t = useTranslations('pillars.specimens.whatsapp');
  return (
    <Frame title={t('title')}>
      <div className="space-y-2.5">
        <p className="beat max-w-[85%] rounded-xl rounded-tl-sm bg-muted px-3.5 py-2.5" style={beat(100)}>
          {t('m1')}
        </p>
        <div
          className="beat ml-auto max-w-[85%] rounded-xl rounded-tr-sm border border-border px-3.5 py-2.5"
          style={beat(320)}
        >
          <p>{t('m2')}</p>
          <p className="mt-2 inline-flex items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 text-xs">
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
            >
              <path d="M4 1.5h5.5L12.5 4.5V14a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V2a.5.5 0 0 1 .5-.5Z" />
              <path d="M9.5 1.5v3h3" />
            </svg>
            {t('file')}
          </p>
        </div>
        <p className="beat max-w-[85%] rounded-xl rounded-tl-sm bg-muted px-3.5 py-2.5" style={beat(540)}>
          {t('m3')}
        </p>
        <p className="beat flex items-center justify-center gap-2 py-1 text-xs font-medium" style={beat(760)}>
          <BlockedIcon className="h-4 w-4" />
          {t('blocked')}
        </p>
        <p
          className="beat ml-auto max-w-[85%] rounded-xl rounded-tr-sm border border-border px-3.5 py-2.5"
          style={beat(960)}
        >
          {t('m4')}
        </p>
      </div>
    </Frame>
  );
}

export function LegacySpecimen() {
  const t = useTranslations('pillars.specimens.legacy');
  const routes = t.raw('routes') as string[];
  const states = ['migrated', 'migrated', 'migrated', 'migrating', 'legacy'] as const;
  const at = [250, 480, 700, 900, 0];
  return (
    <Frame title={t('title')}>
      <table className="w-full">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="pb-2 font-medium">{t('route')}</th>
            <th className="pb-2 text-right font-medium">{t('status')}</th>
          </tr>
        </thead>
        <tbody>
          {routes.map((route, i) => (
            <tr key={route} className="border-t border-border">
              <td className="py-3">
                <code className="font-mono text-[0.8125rem]">{route}</code>
              </td>
              <td className="py-3 text-right">
                <span className={states[i] === 'legacy' ? 'inline-block' : 'beat inline-block'} style={beat(at[i])}>
                  {states[i] === 'migrated' && <Resolved>{t('migrated')}</Resolved>}
                  {states[i] === 'migrating' && (
                    <span className="inline-flex items-baseline gap-1.5 text-muted-foreground">
                      <span aria-hidden className="specimen-ring self-center" />
                      {t('migrating')}
                    </span>
                  )}
                  {states[i] === 'legacy' && (
                    <span className="inline-flex items-baseline gap-1.5">
                      <span aria-hidden className="h-2 w-2 shrink-0 self-center rounded-full border border-muted-foreground" />
                      {t('legacy')}
                    </span>
                  )}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span aria-hidden className="specimen-live" />
        {t('live')}
      </p>
    </Frame>
  );
}
