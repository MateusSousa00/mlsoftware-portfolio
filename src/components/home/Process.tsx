import { useTranslations } from 'next-intl';

const STEPS = ['consultation', 'proposal', 'development', 'launch'] as const;

/** A real sequence, so it keeps its numbers: one hairline runs through them on wide screens. */
export default function Process() {
  const t = useTranslations('process');

  return (
    <section id="process" className="scroll-mt-20 px-6 py-16 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-display text-3xl leading-[1.1] tracking-[-0.01em] md:text-[2.5rem]">{t('heading')}</h2>

        {/* Wide screens: the line runs from the first dot to the last one (start of column 4 = 75% plus
            three-quarters of the three gaps), not on to the edge. */}
        <ol className="relative mt-12 grid gap-x-10 gap-y-10 border-l border-border pl-6 lg:grid-cols-4 lg:border-l-0 lg:pl-0 lg:before:absolute lg:before:-top-px lg:before:left-0 lg:before:h-px lg:before:w-[calc(75%+1.875rem+0.25rem)] lg:before:bg-border lg:before:content-['']">
          {STEPS.map((id, i) => (
            <li key={id} className="relative lg:pt-8">
              <span
                aria-hidden
                className="absolute top-1.5 -left-[calc(1.5rem+4.5px)] h-2 w-2 rounded-full bg-foreground lg:-top-[4.5px] lg:left-0"
              />
              <span className="font-display text-sm tabular-nums text-muted-foreground">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-2 font-display text-lg leading-snug">{t(`${id}.title`)}</h3>
              <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground">{t(`${id}.description`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
