import type { SVGProps } from 'react';
import { cn } from '@/lib/utils';
import { LOGO, type LogoGeometry } from './logo-geometry';

type Props = Omit<SVGProps<SVGSVGElement>, 'viewBox' | 'children' | 'role'> & {
  /** `lockup` = monogram | wordmark, `mark` = monogram, `wordmark` = M&L / SOFTWARE. */
  variant?: keyof typeof LOGO;
  /** `mono` paints the accent L in the text colour too. */
  tone?: 'color' | 'mono';
  title?: string;
  /** Hide from assistive tech when the surrounding link already names the brand. */
  decorative?: boolean;
};

/**
 * The M&L logo as inline SVG. Ink follows `currentColor` and the L uses the brand green,
 * so it adapts to the theme through CSS alone (no theme read, no mount gate).
 * Size it with a height class, e.g. `className="h-10 w-auto"`.
 */
export function Logo({
  variant = 'lockup',
  tone = 'color',
  title = 'M&L Software',
  decorative = false,
  className,
  ...props
}: Props) {
  const geometry: LogoGeometry = LOGO[variant];
  const a11y = decorative
    ? ({ 'aria-hidden': true, focusable: 'false' } as const)
    : ({ role: 'img', 'aria-label': title } as const);

  return (
    <svg
      viewBox={geometry.viewBox}
      fill="currentColor"
      className={cn('shrink-0', className)}
      {...a11y}
      {...props}
    >
      {geometry.ink.map((d, i) => (
        <path key={`ink-${i}`} d={d} />
      ))}
      {geometry.rule?.map((d, i) => (
        <path key={`rule-${i}`} d={d} shapeRendering="crispEdges" />
      ))}
      {geometry.accent.map((d, i) => (
        <path key={`accent-${i}`} d={d} className={tone === 'color' ? 'fill-brand' : undefined} />
      ))}
    </svg>
  );
}
