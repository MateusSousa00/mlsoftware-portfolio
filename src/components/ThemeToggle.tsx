'use client';

import { useTheme } from 'next-themes';
import { flushSync } from 'react-dom';

/**
 * Light/dark switch. Both icons render and CSS shows the right one, so nothing depends on
 * the resolved theme during render (no mount gate, no layout shift). Choosing the theme the
 * OS already uses goes back to "system", so the site keeps following the OS afterwards.
 */
export function ThemeToggle({ label }: { label: string }) {
  const { resolvedTheme, systemTheme, setTheme } = useTheme();

  const toggle = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    const value = next === systemTheme ? 'system' : next;
    // Crossfade with a view transition; flushSync applies the class inside the DOM-update callback.
    if (!document.startViewTransition) {
      setTheme(value);
      return;
    }
    document.startViewTransition(() => flushSync(() => setTheme(value)));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] dark:hidden">
        <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
      </svg>
      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="hidden h-[18px] w-[18px] dark:block">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
    </button>
  );
}
