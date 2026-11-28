import { useLocale, useTranslations } from 'next-intl';
import { routing } from '@/i18n/routing';
import { LocaleMenu } from './LocaleMenu';

export default function LocaleSwitcher({ side, align }: { side?: 'bottom' | 'top'; align?: 'start' | 'end' }) {
  const t = useTranslations('LocaleSwitcher');
  const locale = useLocale();

  return (
    <LocaleMenu
      current={locale}
      label={t('label')}
      side={side}
      align={align}
      items={routing.locales.map((cur) => ({ locale: cur, label: t('locale', { locale: cur }) }))}
    />
  );
}
