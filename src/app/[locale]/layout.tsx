import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import ClickTracking from '@/components/shared/ClickTracking';
import FloatingWhatsApp from '@/components/shared/FloatingWhatsApp';
import { hasLocale, Locale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

const SITE_URL = 'https://mlsoftware.com.br';

type Props = {
  children: ReactNode;
  params: Promise<{ locale: Locale }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(props: Omit<Props, 'children'>) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale });

  const path = locale === routing.defaultLocale ? '/' : `/${locale}`;

  // og:image comes from the file-based ./opengraph-image route (one per locale, content-hashed URL).
  // X/Twitter falls back to og:image, so the card only needs its type.
  return {
    metadataBase: new URL(SITE_URL),
    title: t('metadata.title'),
    description: t('metadata.description'),
    applicationName: 'M&L Software',
    alternates: {
      canonical: path,
      languages: {
        'pt-BR': '/',
        en: '/en',
        es: '/es',
        'x-default': '/'
      }
    },
    openGraph: {
      title: t('metadata.title'),
      description: t('metadata.description'),
      url: path,
      siteName: 'M&L Software',
      locale: locale === 'pt' ? 'pt_BR' : locale,
      type: 'website'
    },
    twitter: {
      card: 'summary_large_image',
      title: t('metadata.title'),
      description: t('metadata.description')
    }
  } satisfies Metadata;
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Client components only need these namespaces; everything else renders on the server.
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={{ contactForm: messages.contactForm, contactCta: messages.contactCta }}>
      <Header />
      <main className="pt-16 lg:pt-[4.5rem]">{children}</main>
      <Footer />
      <FloatingWhatsApp />
      <ClickTracking />
    </NextIntlClientProvider>
  );
}
