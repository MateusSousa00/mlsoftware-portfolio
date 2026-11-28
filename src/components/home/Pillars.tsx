import type { CSSProperties, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { CheckIcon, ReplayIcon } from '@/components/icons';
import { PILLAR_IDS } from '@/components/console/console-data';
import {
  DocumentsSpecimen,
  LegacySpecimen,
  PaymentsSpecimen,
  WhatsAppSpecimen
} from '@/components/specimens/Specimens';
import { PillarStory } from './PillarStory';

export const PILLARS = PILLAR_IDS;

const SPECIMENS: Record<(typeof PILLARS)[number], ReactNode> = {
  payments: <PaymentsSpecimen />,
  documents: <DocumentsSpecimen />,
  whatsapp: <WhatsAppSpecimen />,
  legacy: <LegacySpecimen />
};

/** Every area links to the case that covers it (the fintech case spans all four). */
const EVIDENCE: Partial<Record<(typeof PILLARS)[number], string>> = {
  payments: '#case-fintech',
  documents: '#case-fintech',
  whatsapp: '#case-fintech',
  legacy: '#case-fintech'
};

/**
 * The four areas. Large screens: a pinned scene — text and specimen stay fixed side by side (top
 * and bottom edges on one line) while scrolling through the section swaps the step, replays its
 * specimen and fills the progress rail. One card frame and one controls row (rail + replay) stay put;
 * only the step's text and the specimen's contents change. Small screens: stacked pairs, text first,
 * each specimen building once as it comes into view. Same DOM for both (pairs; `display: contents`
 * on large screens).
 */
export default function Pillars() {
  const t = useTranslations('pillars');
  const tc = useTranslations('console');

  return (
    <section id="solutions" className="scroll-mt-20 px-6 pt-16 pb-6 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl lg:max-w-[38rem]">
          <h2 className="font-display text-3xl leading-[1.1] tracking-[-0.01em] md:text-[2.5rem]">{t('heading')}</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t('subheading')}</p>
        </div>

        <div data-story className="story mt-10 lg:mt-16" style={{ '--steps': PILLARS.length } as CSSProperties}>
          <div className="story-pin">
            <div className="story-grid">
              {/* Large screens: one card behind every specimen (with its "Simulação" label), so a step
                  swap changes only what is inside it. Same geometry as the specimens' own frame. */}
              <div aria-hidden className="story-frame">
                <div className="flex items-center justify-end border-b border-border px-4 py-3">
                  <p className="text-xs leading-5 text-muted-foreground">{tc('honesty')}</p>
                </div>
              </div>
              {PILLARS.map((id, i) => (
                <div key={id} className="story-pair grid gap-8 border-t border-border py-10">
                  <article
                    id={id}
                    data-step={i}
                    data-current={i === 0 ? '' : undefined}
                    className="story-step scroll-mt-24"
                  >
                    <h3 className="font-display text-2xl leading-tight md:text-[1.75rem] lg:[text-box:trim-start_cap_alphabetic]">
                      {t(`items.${id}.title`)}
                    </h3>
                    <p className="mt-5 flex max-w-xl gap-3 text-lg font-medium leading-snug">
                      <CheckIcon className="mt-0.5 h-6 w-6 shrink-0 text-brand" strokeWidth={2} />
                      <span>
                        <span className="sr-only">{t('resultLabel')}: </span>
                        {t(`items.${id}.result`)}
                      </span>
                    </p>
                    {EVIDENCE[id] && (
                      <a
                        href={EVIDENCE[id]}
                        className="mt-3 ml-9 inline-flex text-sm font-medium text-signal underline decoration-signal/40 underline-offset-4 transition-colors hover:decoration-signal"
                      >
                        {t('evidence')}
                      </a>
                    )}
                    <div className="mt-7 max-w-xl space-y-3 leading-relaxed">
                      <p className="text-muted-foreground">
                        <span className="sr-only">{t('whyLabel')}: </span>
                        {t(`items.${id}.why`)}
                      </p>
                      <p>
                        <span className="sr-only">{t('whatLabel')}: </span>
                        {t(`items.${id}.what`)}
                      </p>
                    </div>
                  </article>

                  <figure data-figure={i} data-current={i === 0 ? '' : undefined} className="story-figure min-w-0">
                    <div className="specimen-shell w-full">
                      <div aria-hidden className="specimen-stage">
                        {SPECIMENS[id]}
                      </div>
                      <figcaption className="sr-only">{t(`specimens.${id}.caption`)}</figcaption>
                      <div className="story-replay mt-3 -mr-2.5 flex justify-end">
                        <button
                          type="button"
                          data-replay
                          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <ReplayIcon className="h-3.5 w-3.5" />
                          {t('replay')}
                        </button>
                      </div>
                    </div>
                  </figure>
                </div>
              ))}
              {/* Large screens: the scene's controls, outside the swap — where you are (each segment
                  jumps to its step) and a replay of the current specimen. */}
              <div className="story-controls">
                <div role="group" aria-label={t('stepsLabel')} className="flex flex-1 gap-2">
                  {PILLARS.map((id, seg) => (
                    <button
                      key={id}
                      type="button"
                      data-goto={seg}
                      aria-label={tc('goTo', { pillar: t(`items.${id}.title`) })}
                      aria-current={seg === 0 ? 'step' : undefined}
                      className="group flex h-8 flex-1 items-center rounded-sm"
                    >
                      <span className="relative h-0.5 w-full overflow-hidden rounded-full bg-input transition-colors group-hover:bg-muted-foreground">
                        <span
                          data-fill={seg}
                          className="absolute inset-0 origin-left bg-foreground"
                          style={{ transform: 'scaleX(0)' }}
                        />
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-replay
                  className="-mr-2.5 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <ReplayIcon className="h-3.5 w-3.5" />
                  {t('replay')}
                </button>
              </div>
            </div>
          </div>
          {/* Large screens: the scroll distance the pinned scene plays over. */}
          <div aria-hidden className="story-runway" />
        </div>
        <PillarStory />
      </div>
    </section>
  );
}
