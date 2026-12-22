import { useTranslations } from 'next-intl';
import { Logo } from '@/components/brand/Logo';
import { BrandName } from '@/components/brand/BrandName';
import { LinkedInIcon, InstagramIcon } from '@/components/icons';
import LocaleSwitcher from './LocaleSwitcher';
import { whatsappUrl, calendarUrl } from '@/lib/contact';

const NAV = [
  { key: 'solutions', href: '#solutions' },
  { key: 'packages', href: '#packages' },
  { key: 'cases', href: '#cases' },
  { key: 'contact', href: '#contact' }
] as const;

/** Company identifiers, public on purpose: business buyers look for them. */
const EMAIL = 'contact@mlsoftware.tech';
const CNPJ = '48.326.832/0001-29';
const LINKEDIN_URL = 'https://www.linkedin.com/company/mlsoftware/';
const INSTAGRAM_URL = 'https://instagram.com/mlsoftwareai';

export function Footer() {
  const t = useTranslations('footer');
  const tn = useTranslations('header.nav');
  const tc = useTranslations('contactCta');
  const whatsapp = whatsappUrl();
  const calendly = calendarUrl();
  const year = new Date().getFullYear();

  return (
    <footer className="px-6 pb-10">
      <div className="mx-auto max-w-6xl border-t border-border pt-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-x-12">
          <div>
            <Logo variant="lockup" className="h-12 w-auto" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-foreground">{t('tagline')}</p>
            <div className="mt-5 flex items-center gap-1">
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('linkedin')}
                data-track="linkedin:footer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LinkedInIcon className="h-5 w-5" />
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('instagram')}
                data-track="instagram:footer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <InstagramIcon className="h-5 w-5" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8">
            <nav aria-label={t('navLabel')}>
              <p className="text-sm font-semibold">{t('navLabel')}</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {NAV.map(({ key, href }) => (
                  <li key={key}>
                    <a href={href} className="transition-colors hover:text-foreground">
                      {tn(key)}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <p className="text-sm font-semibold">{t('contactLabel')}</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>
                  <a href={`mailto:${EMAIL}`} className="transition-colors hover:text-foreground">
                    {EMAIL}
                  </a>
                </li>
                <li>
                  <a
                    href={calendly || '#contact'}
                    target={calendly ? '_blank' : undefined}
                    rel={calendly ? 'noopener noreferrer' : undefined}
                    data-track="schedule"
                    className="transition-colors hover:text-foreground"
                  >
                    {tc('book')}
                  </a>
                </li>
                {whatsapp && (
                  <li>
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-track="whatsapp:footer"
                      className="transition-colors hover:text-foreground"
                    >
                      {tc('whatsapp')}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p>
              © {year} <BrandName />. {t('rights')} {t('cnpj')} <span className="tabular-nums">{CNPJ}</span>
            </p>
            <p>{t('simulation')}</p>
          </div>
          <LocaleSwitcher side="top" />
        </div>
      </div>
    </footer>
  );
}
