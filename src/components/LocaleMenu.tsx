'use client';

import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from 'react';
import { useParams } from 'next/navigation';
import type { Locale } from 'next-intl';
import { CheckIcon, ChevronDownIcon } from '@/components/icons';
import { usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

type Item = { locale: Locale; label: string };

type Props = {
  current: Locale;
  items: Item[];
  /** Accessible name of the control, e.g. "Alterar idioma". */
  label: string;
  /** Open below (header, menu) or above (footer, near the bottom of the page). */
  side?: 'bottom' | 'top';
  align?: 'start' | 'end';
};

/**
 * Language switcher in the site's own components (no native <select> popup): a quiet trigger and
 * a small panel. Arrow keys, Home/End and Escape work; Tab or a click outside closes it. Switching
 * runs inside a transition, so the page crossfades.
 */
export function LocaleMenu({ current, items, label, side = 'bottom', align = 'end' }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const currentLabel = items.find((item) => item.locale === current)?.label ?? current;

  useEffect(() => {
    if (!open) return;
    const index = Math.max(0, items.findIndex((item) => item.locale === current));
    itemRefs.current[index]?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open, items, current]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const choose = (locale: Locale) => {
    close(true);
    if (locale === current) return;
    startTransition(() => {
      // @ts-expect-error -- pathname and params come from the current route, so they always match.
      router.replace({ pathname, params }, { locale });
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const list = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    const move = (to: number) => {
      event.preventDefault();
      list[(to + list.length) % list.length]?.focus();
    };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(list.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab') close(false);
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={open ? onKeyDown : undefined}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${label}: ${currentLabel}`}
        disabled={isPending}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60 aria-expanded:text-foreground"
      >
        {currentLabel}
        <ChevronDownIcon
          className={cn(
            'h-3.5 w-3.5 transition-transform duration-150 ease-out motion-reduce:transition-none',
            open !== (side === 'top') && 'rotate-180'
          )}
        />
      </button>
      <div
        id={menuId}
        role="menu"
        aria-label={label}
        hidden={!open}
        className={cn(
          'menu-pop absolute z-50 min-w-44 rounded-xl border border-border bg-card p-1 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.35)]',
          side === 'top' ? 'bottom-full mb-2 [--pop-y:4px]' : 'top-full mt-2',
          align === 'end' ? 'right-0' : 'left-0',
          side === 'top' ? (align === 'end' ? 'origin-bottom-right' : 'origin-bottom-left') : align === 'end' ? 'origin-top-right' : 'origin-top-left'
        )}
      >
        {items.map((item, i) => {
          const selected = item.locale === current;
          return (
            <button
              key={item.locale}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              tabIndex={-1}
              lang={item.locale === 'pt' ? 'pt-BR' : item.locale}
              onClick={() => choose(item.locale)}
              className="flex w-full items-center justify-between gap-6 rounded-lg px-3 py-2 text-left text-sm text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
            >
              {item.label}
              {selected && <CheckIcon className="h-4 w-4 text-brand" strokeWidth={2} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
