'use client';

import { useId, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { BlockedIcon, CheckIcon } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { trackFormSubmission } from './FacebookPixel';

type Field = 'name' | 'email' | 'message';
type Status = { kind: 'ready' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string };

interface ContactApiResponse {
  success?: boolean;
  error?: string;
}

/**
 * The contact form as a console, in the same frame as the hero's operations log: fields are
 * prompts, problems come back as ⊘ lines in the page language, and the result lands in the status
 * bar like any other event. Ctrl/⌘ + Enter sends from the message field.
 */
export default function ContactForm() {
  const t = useTranslations('contactForm');
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<Record<Field, string>>({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<Status>({ kind: 'ready' });
  /** What was sent, echoed back in the sent state like the log's last entry. */
  const [sent, setSent] = useState<Record<Field, string> | null>(null);
  /** Where the prompt cursor sits: Nome until the visitor focuses another field. */
  const [active, setActive] = useState<Field>('name');

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = e.target.name as Field;
    setForm({ ...form, [field]: e.target.value });
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
    if (status.kind === 'error') setStatus({ kind: 'ready' });
  };

  const valid: Record<Field, boolean> = {
    name: form.name.trim().length >= 2,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email),
    message: form.message.trim().length >= 30
  };
  const errorCount = Object.values(errors).filter(Boolean).length;

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    if (!valid.name) next.name = t('nameError');
    if (!valid.email) next.email = form.email.trim() ? t('emailError') : t('emailRequired');
    if (!valid.message) next.message = t('messageError');
    setErrors(next);
    const first = (['name', 'email', 'message'] as const).find((f) => next[f]);
    if (first) document.getElementById(`${id}-${first}`)?.focus();
    return !first;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status.kind === 'sending' || !validate()) return;
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const result: ContactApiResponse = await res.json().catch(() => ({}));
      if (res.ok) {
        setSent(form);
        setStatus({ kind: 'sent' });
        setForm({ name: '', email: '', message: '' });
        trackFormSubmission();
      } else {
        setStatus({ kind: 'error', message: result.error || t('errorMessage') });
      }
    } catch {
      setStatus({ kind: 'error', message: t('networkErrorMessage') });
    }
  };

  const sendShortcut = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  const cursorOn = (field: Field) => active === field && !form[field];

  const fieldProps = (field: Field, className?: string) => ({
    id: `${id}-${field}`,
    name: field,
    value: form[field],
    onChange: handleChange,
    onFocus: () => setActive(field),
    placeholder: t(`${field}Placeholder`),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-${field}-error` : undefined,
    className: cn(
      'block w-full resize-none bg-transparent font-mono text-[0.9375rem] leading-relaxed text-foreground caret-foreground outline-none placeholder:text-muted-foreground',
      // While the block cursor shows, the text starts after it and the native caret hides under it.
      cursorOn(field) && 'indent-[0.9em] caret-transparent',
      className
    )
  });

  const row = (field: Field, control: ReactNode) => (
    <div
      className={cn(
        'grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-3 px-4 py-3 transition-colors focus-within:bg-muted/50 sm:grid-cols-[6.5rem_minmax(0,1fr)]',
        errors[field] ? 'shadow-[inset_2px_0_0_var(--foreground)]' : 'focus-within:shadow-[inset_2px_0_0_var(--ring)]'
      )}
    >
      <label htmlFor={`${id}-${field}`} className="font-mono text-[0.8125rem] leading-[1.5234rem] text-muted-foreground">
        {t(field)} <span aria-hidden>›</span>
      </label>
      <div className="relative min-w-0">
        {control}
        {cursorOn(field) && (
          <span aria-hidden className="prompt-cursor" style={field === 'message' ? { top: '0.8125em' } : undefined} />
        )}
      </div>
      {errors[field] && (
        <p id={`${id}-${field}-error`} className="col-start-2 mt-1.5 flex items-start gap-1.5 text-sm text-foreground">
          <BlockedIcon className="mt-[0.1875rem] h-3.5 w-3.5 shrink-0 text-destructive" />
          {errors[field]}
        </p>
      )}
    </div>
  );

  return (
    <div role="group" aria-labelledby={`${id}-title`} className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h3 id={`${id}-title`} className="text-sm font-semibold">
          {t('heading')}
        </h3>
      </div>

      {status.kind === 'sent' ? (
        <>
          {/* Same frame as the form: the result is the log's next line, the status bar stays. */}
          <div className="min-h-[17rem] py-6">
            <div role="status" className="px-4">
              <p className="flex items-center gap-3 font-medium">
                <CheckIcon className="h-4 w-4 shrink-0 text-brand" strokeWidth={2} />
                {t('sentTitle')}
              </p>
              <p className="mt-1.5 pl-7 leading-relaxed text-balance text-muted-foreground">{t('successMessage')}</p>
            </div>
            {sent && (
              <dl className="mt-5 space-y-1.5 border-t border-border px-4 pt-5 font-mono">
                {(['name', 'email', 'message'] as const).map((field) => (
                  <div key={field} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                    <dt className="pt-0.5 text-[0.8125rem] text-muted-foreground">
                      {t(field)} <span aria-hidden>›</span>
                    </dt>
                    <dd className="line-clamp-3 text-[0.9375rem] leading-relaxed break-words">{sent[field]}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden className="grid h-3.5 w-3.5 place-items-center">
                <span className="h-2 w-2 rounded-full bg-brand" />
              </span>
              {t('sentStatus')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(null);
                setStatus({ kind: 'ready' });
              }}
              className={buttonVariants({ intent: 'secondary', size: 'sm' })}
            >
              {t('sendAnother')}
            </button>
          </div>
        </>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate>
          <p className="px-4 pt-4 pb-2 text-sm text-muted-foreground">{t('subheading')}</p>
          <div className="divide-y divide-border border-y border-border">
            {row('name', <input type="text" autoComplete="name" {...fieldProps('name')} />)}
            {row('email', <input type="email" autoComplete="email" inputMode="email" {...fieldProps('email')} />)}
            {row(
              'message',
              <textarea
                rows={3}
                onKeyDown={sendShortcut}
                {...fieldProps('message', '[field-sizing:content] min-h-[3lh] max-h-[12lh] sm:min-h-[2lh]')}
              />
            )}
          </div>
          {status.kind === 'error' && (
            <p role="alert" className="flex items-center gap-2 border-b border-border px-4 py-3 text-sm">
              <BlockedIcon className="h-4 w-4 shrink-0 text-destructive" />
              {status.message}
            </p>
          )}
          <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            {/* The status bar reports the form's real state, like the hero log reports events. */}
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden className="grid h-3.5 w-3.5 place-items-center">
                {status.kind === 'sending' ? (
                  <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-border border-t-foreground" />
                ) : errorCount > 0 || status.kind === 'error' ? (
                  <BlockedIcon className="h-3.5 w-3.5 text-destructive" />
                ) : valid.name && valid.email && valid.message ? (
                  <span className="h-2 w-2 rounded-full bg-brand" />
                ) : (
                  <span className="h-2 w-2 rounded-full border border-muted-foreground" />
                )}
              </span>
              {status.kind === 'sending'
                ? t('sending')
                : status.kind === 'error'
                  ? t('failed')
                  : errorCount > 0
                    ? t('toFix', { n: errorCount })
                    : valid.name && valid.email && valid.message
                      ? t('ready')
                      : t('incomplete')}
            </p>
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-muted-foreground md:inline">{t('shortcut')}</span>
              <button
                type="submit"
                disabled={status.kind === 'sending'}
                className={cn(buttonVariants({ size: 'sm' }), 'w-full sm:w-auto')}
              >
                {t('send')}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
