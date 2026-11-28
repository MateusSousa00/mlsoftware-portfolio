import { useTranslations } from 'next-intl';
import { CheckIcon } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const PACKAGES = ['squad', 'automation', 'ai'] as const;

/**
 * Decision first: the formats side by side as a real table on wider screens (read across a row
 * to compare), stacked blocks on phones. No "most popular" badge — the choice depends on the case.
 */
export default function Packages() {
  const t = useTranslations('packages');
  const th = useTranslations('header');
  const calendly = process.env.NEXT_PUBLIC_CALENDIFY_URL || '';
  const includes = (id: (typeof PACKAGES)[number]) => t.raw(`items.${id}.includes`) as string[];

  return (
    <section id="packages" className="scroll-mt-20 px-6 py-16 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl leading-[1.1] tracking-[-0.01em] md:text-[2.5rem]">{t('heading')}</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t('subheading')}</p>
        </div>

        {/* md+: comparison table */}
        <table className="mt-12 hidden w-full table-fixed border-collapse text-left md:table">
          <caption className="sr-only">{t('caption')}</caption>
          <colgroup>
            <col className="w-[16%]" />
            <col />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr className="align-top">
              <td />
              {PACKAGES.map((id) => (
                <th key={id} scope="col" className="px-5 pb-5 font-normal">
                  <span className="block text-sm text-muted-foreground">{t(`items.${id}.type`)}</span>
                  <span className="mt-1 block font-display text-xl leading-snug">{t(`items.${id}.name`)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="align-baseline">
            <tr className="border-t border-border">
              <th scope="row" className="py-5 pr-4 text-sm font-semibold">
                {t('labels.when')}
              </th>
              {PACKAGES.map((id) => (
                <td key={id} className="px-5 py-5 leading-relaxed">
                  {t(`items.${id}.when`)}
                </td>
              ))}
            </tr>
            <tr className="border-t border-border">
              <th scope="row" className="py-5 pr-4 text-sm font-semibold">
                {t('labels.includes')}
              </th>
              {PACKAGES.map((id) => (
                <td key={id} className="px-5 py-5">
                  <ul className="space-y-2.5">
                    {includes(id).map((item) => (
                      <li key={item} className="flex gap-2.5 text-[0.9375rem] leading-snug">
                        <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" strokeWidth={2} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* phones: one block per format */}
        <div className="mt-10 md:hidden">
          {PACKAGES.map((id) => (
            <article key={id} className="border-t border-border py-8">
              <p className="text-sm text-muted-foreground">{t(`items.${id}.type`)}</p>
              <h3 className="mt-1 font-display text-xl leading-snug">{t(`items.${id}.name`)}</h3>
              <p className="mt-5 text-sm font-semibold">{t('labels.when')}</p>
              <p className="mt-1.5 leading-relaxed">{t(`items.${id}.when`)}</p>
              <p className="mt-5 text-sm font-semibold">{t('labels.includes')}</p>
              <ul className="mt-2 space-y-2.5">
                {includes(id).map((item) => (
                  <li key={item} className="flex gap-2.5 leading-snug">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" strokeWidth={2} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {/* One way forward for all three: the first conversation is where the format gets chosen. */}
        <div
          data-floating-hide
          className="mt-6 flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between md:mt-0"
        >
          <p className="max-w-xl leading-relaxed text-muted-foreground">{t('helper')}</p>
          <a
            href={calendly || '#contact'}
            target={calendly ? '_blank' : undefined}
            rel={calendly ? 'noopener noreferrer' : undefined}
            data-track="schedule"
            className={cn(buttonVariants({ size: 'md' }), 'w-full sm:w-auto')}
          >
            {th('cta')}
          </a>
        </div>
      </div>
    </section>
  );
}
