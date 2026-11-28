import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { WhatsAppIcon } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import LocaleSwitcher from './LocaleSwitcher';
import { MobileMenu } from './MobileMenu';
import { ThemeToggle } from './ThemeToggle';
import { whatsappUrl, calendarUrl } from '@/lib/contact';

const NAV = [
  { key: 'solutions', href: '#solutions' },
  { key: 'packages', href: '#packages' },
  { key: 'cases', href: '#cases' },
  { key: 'contact', href: '#contact' }
] as const;

export function Header() {
  const t = useTranslations('header');
  const tc = useTranslations('contactCta');
  const whatsapp = whatsappUrl();
  const calendly = calendarUrl();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 py-3">
        <Link href="/" aria-label="M&L Software" className="flex items-center rounded-sm">
          <Logo variant="lockup" decorative className="h-8 w-auto min-[360px]:h-10 sm:h-11 lg:h-12" />
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex">
          {NAV.map(({ key, href }) => (
            <a key={key} href={href} className="rounded-md px-2 py-1 transition-colors hover:text-foreground">
              {t(`nav.${key}`)}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle label={t('toggleTheme')} />
          <div className="mr-2 hidden lg:block">
            <LocaleSwitcher />
          </div>
          {/* Secondary here: the hero and contact section carry the solid primary. */}
          <a
            href="#contact"
            className={cn(
              buttonVariants({ intent: 'secondary', size: 'sm' }),
              'ml-1 hidden sm:inline-flex sm:h-10 sm:px-5'
            )}
          >
            {t('cta')}
          </a>
          <MobileMenu labels={{ open: t('menu'), close: t('close') }}>
            <nav className="flex flex-col text-lg font-medium">
              {NAV.map(({ key, href }) => (
                <a
                  key={key}
                  href={href}
                  className="border-b border-border py-3.5 transition-colors hover:text-muted-foreground"
                >
                  {t(`nav.${key}`)}
                </a>
              ))}
            </nav>
            <div className="flex items-center justify-between border-b border-border py-2">
              {/* The trigger carries its own label ("Alterar idioma: Português"). */}
              <span aria-hidden className="text-lg font-medium">
                {t('language')}
              </span>
              <LocaleSwitcher align="end" />
            </div>
            {/* The sheet is also the phone's shortcut to the contact actions, at thumb height. */}
            <div className="mt-auto grid gap-3 pt-8">
              <a
                href={calendly || '#contact'}
                target={calendly ? '_blank' : undefined}
                rel={calendly ? 'noopener noreferrer' : undefined}
                data-track="schedule"
                className={buttonVariants({ size: 'lg' })}
              >
                {tc('book')}
              </a>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="whatsapp:menu"
                  className={buttonVariants({ intent: 'secondary', size: 'lg' })}
                >
                  <WhatsAppIcon className="h-[1.125rem] w-[1.125rem]" />
                  {tc('whatsapp')}
                </a>
              )}
            </div>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
