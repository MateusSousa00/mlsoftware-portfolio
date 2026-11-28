import { useTranslations } from 'next-intl';
import { CheckIcon } from '@/components/icons';

const AREAS = ['payments', 'documents', 'whatsapp', 'legacy'] as const;
const OTHERS = ['commerce', 'services'] as const;

/** Case files on hairlines: what was built, which areas it proves, and where to verify it. */
export default function Projects() {
  const t = useTranslations('projects');
  const tp = useTranslations('pillars.items');
  /** The case's own outcomes (the area results that link here as evidence, told for this case). */
  const results = t.raw('items.fintech.results') as string[];

  return (
    <section id="cases" className="scroll-mt-20 px-6 py-16 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl leading-[1.1] tracking-[-0.01em] md:text-[2.5rem]">{t('heading')}</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t('subheading')}</p>
        </div>

        {/* The case that backs the four areas, in full. */}
        <article
          id="case-fintech"
          className="mt-12 grid scroll-mt-24 gap-8 border-t border-border py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-x-12"
        >
          <div>
            <p className="text-sm text-muted-foreground">{t('items.fintech.tag')}</p>
            <h3 className="mt-1 font-display text-2xl leading-snug">{t('items.fintech.name')}</h3>
            <p className="mt-6 text-sm font-semibold">{t('labels.built')}</p>
            <p className="mt-1.5 max-w-xl leading-relaxed text-muted-foreground">{t('items.fintech.description')}</p>
            <p className="mt-6 text-sm font-semibold">{t('labels.areas')}</p>
            <ul className="mt-2.5 flex flex-wrap gap-2 lg:grid lg:w-fit lg:grid-cols-2">
              {AREAS.map((area) => (
                <li key={area}>
                  <a
                    href={`#${area}`}
                    className="inline-flex rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                  >
                    {tp(`${area}.title`)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {/* Real outcomes, set like the areas' result claims — not in a frame like the simulations. */}
          <div className="self-start lg:pt-0.5">
            <p className="text-sm font-semibold">{t('labels.results')}</p>
            <ul className="mt-4 space-y-5">
              {results.map((result) => (
                <li key={result} className="flex gap-3 text-lg font-medium leading-snug">
                  <CheckIcon className="mt-0.5 h-6 w-6 shrink-0 text-brand" strokeWidth={2} />
                  <span className="text-balance">{result}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* Other work, kept compact so it supports rather than competes. */}
        <div className="border-t border-border pt-8">
          <h3 className="font-display text-xl leading-snug">{t('labels.others')}</h3>
          <ul className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-x-12">
            {OTHERS.map((id) => (
              <li key={id}>
                <p className="text-sm text-muted-foreground">{t(`items.${id}.tag`)}</p>
                <p className="mt-1 font-semibold">{t(`items.${id}.name`)}</p>
                <p className="mt-1.5 max-w-xl leading-relaxed text-muted-foreground">{t(`items.${id}.description`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
