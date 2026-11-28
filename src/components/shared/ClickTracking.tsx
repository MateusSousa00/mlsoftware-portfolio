'use client';

import { useEffect } from 'react';
import { trackScheduleClick, trackWhatsAppClick } from './FacebookPixel';

/**
 * One delegated listener for conversion clicks, so the CTAs themselves stay server-rendered.
 * Mark a link with `data-track="schedule"` or `data-track="whatsapp:<source>"`.
 */
export default function ClickTracking() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element | null)?.closest<HTMLElement>('[data-track]');
      const value = target?.dataset.track;
      if (!value) return;
      if (value === 'schedule') trackScheduleClick();
      else if (value.startsWith('whatsapp:')) trackWhatsAppClick(value.slice('whatsapp:'.length));
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  return null;
}
