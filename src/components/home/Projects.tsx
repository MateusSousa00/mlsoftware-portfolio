import { useTranslations } from 'next-intl';

const ITEMS = ['commerce', 'services'] as const;

/** Selected work on a hairline: each project's area, name and what was built. */
export default function Projects() {
  const t = useTranslations('projects');

  return (
    <section id="cases" className="scroll-mt-20 px-6 py-16 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl leading-[1.1] tracking-[-0.01em] md:text-[2.5rem]">{t('heading')}</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t('subheading')}</p>
        </div>

        <ul className="mt-12 grid gap-8 border-t border-border pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-x-12">
          {ITEMS.map((id) => (
            <li key={id}>
              <p className="text-sm text-muted-foreground">{t(`items.${id}.tag`)}</p>
              <h3 className="mt-1 font-semibold">{t(`items.${id}.name`)}</h3>
              <p className="mt-1.5 max-w-xl leading-relaxed text-muted-foreground">{t(`items.${id}.description`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
