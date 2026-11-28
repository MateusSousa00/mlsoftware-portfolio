import { cva, type VariantProps } from 'class-variance-authority';

/**
 * One button system for links and buttons alike (server-safe: it only returns classes).
 * Primary is ink on paper / paper on graphite; green never fills a button.
 */
export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100',
  {
    variants: {
      intent: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary/88',
        secondary: 'border border-input text-foreground hover:border-foreground/50 hover:bg-muted/70',
        quiet: 'text-muted-foreground hover:bg-muted hover:text-foreground'
      },
      size: {
        sm: 'h-9 px-3.5 text-sm',
        md: 'h-11 px-5 text-[0.9375rem]',
        lg: 'h-12 px-6 text-base'
      }
    },
    defaultVariants: { intent: 'primary', size: 'md' }
  }
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
