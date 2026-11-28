import { ReactNode, ViewTransition } from 'react';
import type { Viewport } from 'next';
import { Archivo } from 'next/font/google';
import localFont from 'next/font/local';
import { getLocale } from 'next-intl/server';
import '@/app/globals.css';
import { ThemeProvider } from '@/providers/ThemeProvider';
import FacebookPixel from '@/components/shared/FacebookPixel';
import { GoogleAnalytics } from '@next/third-parties/google';

type Props = {
  children: ReactNode;
};

// One family, two faces. Text: Archivo variable (weight axis only, 35 KB). Display: a static
// Archivo Expanded ExtraBold instance (14 KB) that echoes the wordmark. Both are small enough to
// preload; together they weigh about half of the two-axis variable font.
const archivo = Archivo({
  subsets: ['latin'],
  variable: '--font-archivo',
  display: 'swap'
});
const archivoDisplay = localFont({
  src: '../assets/fonts/archivo-expanded-800-latin.woff2',
  weight: '800',
  style: 'normal',
  variable: '--font-archivo-display',
  display: 'swap',
  adjustFontFallback: 'Arial'
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4F4F2' },
    { media: '(prefers-color-scheme: dark)', color: '#0F1513' }
  ],
  colorScheme: 'light dark'
};

export default async function RootLayout({ children }: Props) {
  const locale = await getLocale();
  const gaId = process.env.GA_ID;
  const fbPixelId = process.env.FB_PIXEL_ID;

  return (
    <html lang={locale} suppressHydrationWarning data-scroll-behavior="smooth" className={`${archivo.variable} ${archivoDisplay.variable}`}>
      <body className="bg-background font-sans text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {/* Crossfades the page when the locale switcher navigates (router.replace runs in a transition). */}
          <ViewTransition>{children}</ViewTransition>
        </ThemeProvider>
        {fbPixelId && <FacebookPixel pixelId={fbPixelId} />}
        {gaId && <GoogleAnalytics gaId={gaId} />}
      </body>
    </html>
  );
}
