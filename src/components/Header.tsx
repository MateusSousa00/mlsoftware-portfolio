import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import LocaleSwitcher from './LocaleSwitcher';
import { ThemeToggle } from './ThemeToggle';

const NAV = [
  { key: 'solutions', href: '#solutions' },
  { key: 'packages', href: '#packages' },
  { key: 'cases', href: '#cases' },
  { key: 'contact', href: '#contact' }
] as const;

export function Header() {
  const t = useTranslations('header');

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 py-3">
        <Link href="/" aria-label="M&L Software" className="flex items-center rounded-sm">
          <Logo variant="mark" decorative className="h-7 w-auto sm:hidden" />
          <Logo variant="lockup" decorative className="hidden h-11 w-auto sm:block lg:h-12" />
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex">
          {NAV.map(({ key, href }) => (
            <a key={key} href={href} className="rounded-md px-2 py-1 transition-colors hover:text-foreground">
              {t(`nav.${key}`)}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle label={t('toggleTheme')} />
          <LocaleSwitcher />
          <a
            href="#contact"
            className="hidden h-10 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:inline-flex"
          >
            {t('cta')}
          </a>
        </div>
      </div>
    </header>
  );
}
