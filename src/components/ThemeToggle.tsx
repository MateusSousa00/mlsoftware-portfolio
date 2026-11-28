'use client';

import { useTheme } from 'next-themes';
import { flushSync } from 'react-dom';
import { MoonIcon, SunIcon } from '@/components/icons';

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
      <MoonIcon className="h-[18px] w-[18px] dark:hidden" />
      <SunIcon className="hidden h-[18px] w-[18px] dark:block" />
    </button>
  );
}
