'use client';

import { Link } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';

export default function NotFound() {
  const t = useTranslations('notFound');

  return (
    <main className="flex flex-col items-center justify-center min-h-screen text-center px-6">
      <h1 className="text-6xl font-bold mb-6 text-foreground">404</h1>
      <p className="text-xl text-muted-foreground mb-4">{t('message')}</p>
      <Link href="/" className="text-signal underline underline-offset-4 transition hover:text-foreground">
        {t('goHome')}
      </Link>
    </main>
  );
}
