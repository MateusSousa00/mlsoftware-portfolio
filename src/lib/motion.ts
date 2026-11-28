import type { CSSProperties } from 'react';

/**
 * Inline timing for `.enter` elements (the hero's page-load sequence in globals.css).
 * `delay` in ms; `rise` is the travel distance in px (lead elements travel more than support).
 */
export function motion(delay: number, rise?: number): CSSProperties {
  return {
    '--delay': `${delay}ms`,
    ...(rise !== undefined && { '--rise': `${rise}px` })
  } as CSSProperties;
}
