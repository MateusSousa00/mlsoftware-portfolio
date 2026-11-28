import type { CSSProperties, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { EVENTS, PILLAR_IDS, type PillarId } from './console-data';
import { ConsoleStream } from './ConsoleStream';

/**
 * The hero's signature: a simulated operations log from the four areas M&L works in.
 * Server-rendered frame and first rows; the stream continues on the client.
 */
export function OpsConsole({ className, style }: { className?: string; style?: CSSProperties }) {
  const t = useTranslations('console');
  const tp = useTranslations('pillars.items');

  const code = (chunks: ReactNode) => <code>{chunks}</code>;
  const eventLabels = EVENTS.map((event) => t.rich(`events.${event.id}`, { code }));
  // While an event is processing it reads as work in progress ("Conciliando Pix…").
  const pendingLabels = EVENTS.map((event) => t.rich(`pending.${event.id}`, { code }));
  const goTo = Object.fromEntries(
    PILLAR_IDS.map((id) => [id, t('goTo', { pillar: tp(`${id}.title`) })])
  ) as Record<PillarId, string>;

  return (
    <div
      role="group"
      aria-labelledby="console-title"
      aria-describedby="console-summary"
      className={cn('overflow-hidden rounded-2xl border border-border bg-card', className)}
      style={style}
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p id="console-title" className="text-sm font-semibold">
          {t('title')}
        </p>
        <p className="text-xs text-muted-foreground">{t('honesty')}</p>
      </div>
      <p id="console-summary" className="sr-only">
        {t('summary')}
      </p>
      <ConsoleStream
        eventLabels={eventLabels}
        pendingLabels={pendingLabels}
        goTo={goTo}
        labels={{
          listLabel: t('listLabel'),
          running: t('running'),
          paused: t('paused'),
          pause: t('pause'),
          resume: t('resume')
        }}
      />
    </div>
  );
}
