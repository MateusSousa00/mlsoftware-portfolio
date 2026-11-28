'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { WhatsAppIcon } from '@/components/icons';
import { cn } from '@/lib/utils';
import { whatsappUrl } from '@/lib/contact';

/**
 * A quiet shortcut to WhatsApp for the middle of the page on large screens: hidden while the
 * hero, the contact section, the footer or another in-flow call to action (`data-floating-hide`)
 * is on screen, so it never pairs up with a button in the page. On
 * phones it would cover text, and the header already keeps a contact action in reach.
 */
export default function FloatingWhatsApp() {
  const t = useTranslations('contactCta');
  const whatsapp = whatsappUrl();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScreen = new Set<Element>();
    const update = (entries: IntersectionObserverEntry[]) => {
      for (const entry of entries) {
        if (entry.isIntersecting) onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      }
      setVisible(onScreen.size === 0);
    };
    // Hero, contact and footer count once they reach the top two thirds of the screen (a sliver
    // peeking in at the bottom does not hide the button).
    const sections = new IntersectionObserver(update, { rootMargin: '0px 0px -35% 0px' });
    // An in-flow call to action counts only when it is level with the button (bottom of the screen).
    const ctas = new IntersectionObserver(update, { rootMargin: '-70% 0px 0px 0px' });
    document.querySelectorAll('#about, #contact, footer').forEach((el) => sections.observe(el));
    document.querySelectorAll('[data-floating-hide]').forEach((el) => ctas.observe(el));
    return () => {
      sections.disconnect();
      ctas.disconnect();
    };
  }, []);

  if (!whatsapp) return null;

  return (
    <a
      href={whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('whatsapp')}
      data-track="whatsapp:floating-button"
      data-floating
      tabIndex={visible ? undefined : -1}
      aria-hidden={visible ? undefined : true}
      className={cn(
        'fixed right-6 bottom-6 z-40 hidden h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-1 ring-border transition-[opacity,transform,visibility,background-color] duration-200 ease-out hover:bg-primary/88 motion-reduce:transition-opacity lg:flex',
        visible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0 motion-reduce:translate-y-0'
      )}
    >
      <WhatsAppIcon className="h-6 w-6" />
    </a>
  );
}
