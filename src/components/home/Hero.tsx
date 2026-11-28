import { useTranslations } from 'next-intl';
import { OpsConsole } from '@/components/console/OpsConsole';
import { WhatsAppIcon } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { motion } from '@/lib/motion';
import { whatsappUrl, calendarUrl } from '@/lib/contact';

export default function Hero() {
  const t = useTranslations('hero');
  const whatsapp = whatsappUrl();
  const calendly = calendarUrl();

  return (
    <section id="about" className="px-6 pt-12 pb-16 md:pt-20 lg:pb-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-x-12">
        <div>
          {/* One orchestrated entrance: headline, then copy, then actions, then the console. */}
          <h1
            style={motion(0, 6)}
            className="enter-lead font-display text-[2.125rem] leading-[1.04] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem] xl:text-6xl"
          >
            {t('headline')}
          </h1>
          <p style={motion(80, 12)} className="enter mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {t('subheadline')}
          </p>
          <div style={motion(140, 6)} className="enter-lead mt-9 flex flex-col gap-3 sm:flex-row">
            <a
              href={calendly || '#contact'}
              target={calendly ? '_blank' : undefined}
              rel={calendly ? 'noopener noreferrer' : undefined}
              data-track="schedule"
              className={buttonVariants({ size: 'lg' })}
            >
              {t('primaryCTA')}
            </a>
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                data-track="whatsapp:hero"
                className={buttonVariants({ intent: 'secondary', size: 'lg' })}
              >
                <WhatsAppIcon className="h-[1.125rem] w-[1.125rem]" />
                {t('secondaryCTA')}
              </a>
            )}
          </div>
        </div>

        <OpsConsole style={motion(200, 8)} className="enter" />
      </div>
    </section>
  );
}
