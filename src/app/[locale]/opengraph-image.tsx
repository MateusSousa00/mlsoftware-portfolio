import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { LOGO } from '@/components/brand/logo-geometry';
import { routing } from '@/i18n/routing';

export const alt = 'M&L Software';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Route handlers only see their own static params: one image per locale, built at build time.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const PAPER = '#F4F4F2';
const INK = '#0F1312';
const MUTED = '#5E6662';
const GREEN = '#0FA14B';

// Static (non-variable) Archivo instances: the image renderer can't read variable fonts or woff2.
const font = (file: string) => readFile(join(process.cwd(), 'src/assets/fonts', file));

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requested } = await params;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'hero' });
  const [display, medium] = await Promise.all([font('Archivo-ExpandedExtraBold.ttf'), font('Archivo-Medium.ttf')]);

  const lockup = LOGO.lockup;
  const [, , vbWidth, vbHeight] = lockup.viewBox.split(' ').map(Number);
  const logoHeight = 108;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          textAlign: 'center',
          padding: '64px 80px 56px',
          background: PAPER,
          color: INK
        }}
      >
        <svg
          width={(vbWidth / vbHeight) * logoHeight}
          height={logoHeight}
          viewBox={lockup.viewBox}
          fill={INK}
        >
          {[...lockup.ink, ...lockup.rule].map((d, i) => (
            <path key={`i${i}`} d={d} />
          ))}
          {lockup.accent.map((d, i) => (
            <path key={`a${i}`} d={d} fill={GREEN} />
          ))}
        </svg>
        <div
          style={{
            display: 'flex',
            fontFamily: 'Archivo Expanded',
            fontSize: 56,
            lineHeight: 1.08,
            letterSpacing: '-0.02em',
            maxWidth: 960,
            justifyContent: 'center'
          }}
        >
          {t('headline')}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            borderTop: `2px solid ${INK}`,
            paddingTop: 20,
            fontFamily: 'Archivo',
            fontSize: 26,
            color: MUTED
          }}
        >
          mlsoftware.com.br
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Archivo Expanded', data: display, weight: 800, style: 'normal' },
        { name: 'Archivo', data: medium, weight: 500, style: 'normal' }
      ]
    }
  );
}
