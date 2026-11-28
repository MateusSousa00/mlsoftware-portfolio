import { useTranslations } from 'next-intl';
import ContactForm from '@/components/shared/ContactForm';
import { WhatsAppIcon } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { whatsappUrl, calendarUrl } from '@/lib/contact';

/** One contact section: the fastest paths (schedule, WhatsApp) beside the written one (form). */
export default function Contact() {
  const t = useTranslations('contactCta');
  const whatsapp = whatsappUrl();
  const calendly = calendarUrl();

  return (
    <section id="contact" className="scroll-mt-20 px-6 py-16 lg:py-24">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-x-12">
        <div>
          <h2 className="font-display text-3xl leading-[1.1] tracking-[-0.01em] md:text-[2.5rem] lg:[text-box:trim-start_cap_alphabetic]">
            {t('heading')}
          </h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">{t('paragraph')}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={calendly || '#contact'}
              target={calendly ? '_blank' : undefined}
              rel={calendly ? 'noopener noreferrer' : undefined}
              data-track="schedule"
              className={buttonVariants({ size: 'lg' })}
            >
              {t('book')}
            </a>
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                data-track="whatsapp:contact"
                className={buttonVariants({ intent: 'secondary', size: 'lg' })}
              >
                <WhatsAppIcon className="h-[1.125rem] w-[1.125rem]" />
                {t('whatsapp')}
              </a>
            )}
          </div>
        </div>

        <ContactForm />
      </div>
    </section>
  );
}
