/**
 * Contact links from the environment. NEXT_PUBLIC_WHATSAPP_NUMBER may be a phone number
 * ("+55 11 93421-3081") or a full link; either way the page gets a wa.me URL.
 */
export function whatsappUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//.test(raw)) return raw;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 ? `https://wa.me/${digits}` : '';
}

/** Scheduling link; anything that is not an http(s) URL counts as unset (the CTA falls back to #contact). */
export function calendarUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_CALENDIFY_URL || '').trim();
  return /^https?:\/\//.test(raw) ? raw : '';
}
