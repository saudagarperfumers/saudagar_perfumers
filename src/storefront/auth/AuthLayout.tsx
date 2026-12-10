import { useState, type ReactNode, type InputHTMLAttributes } from 'react';
import { Link } from 'react-router';
import { useBlock } from '../../cms/useSite';
import { useAuth } from '../../lib/auth';
import { toFriendlyError } from '../../lib/errors';

export function AuthLayout({ eyebrow, title, children, footer }: { eyebrow: string; title: string; children: ReactNode; footer?: ReactNode }) {
  const brand = useBlock<Record<string, string>>('brand') || {};
  return (
    <div className="min-h-[100svh] w-full bg-white dark:bg-tk-night text-tk-ink dark:text-white flex flex-col">
      <header className="h-16 px-4 sm:px-8 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-tk-gold-line/60 dark:border-tk-gold/50">
        <Link to="/" className="justify-self-start inline-flex items-center gap-2 h-10 min-w-10 -ml-2 px-2 text-[12px] uppercase tracking-[0.18em] text-[#5F5F5F] dark:text-white/60 hover:text-tk-ink dark:hover:text-white">
          <span aria-hidden>←</span>
          <span className="hidden sm:inline">Continue shopping</span>
        </Link>
        <Link to="/" aria-label={`${brand.name || 'Saudagar Perfumers'} home`}>
          {brand.logo_light_bg ? (
            <>
              <img src={brand.logo_light_bg} alt={brand.name || ''} className="h-6 sm:h-7 w-auto object-contain dark:hidden block" />
              {brand.logo_dark_bg && <img src={brand.logo_dark_bg} alt={brand.name || ''} className="h-6 sm:h-7 w-auto object-contain hidden dark:block" />}
            </>
          ) : (
            <span className="text-[15px] sm:text-[17px] tracking-[0.32em] font-medium uppercase">{brand.name || 'Saudagar'}</span>
          )}
        </Link>
        <span aria-hidden />
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-[420px]">
          <p className="sf-eyebrow">{eyebrow}</p>
          <h1 className="text-[24px] sm:text-[28px] font-normal tracking-[-0.015em] mb-8">{title}</h1>
          {children}
          {footer && <div className="mt-8 pt-6 border-t border-tk-gold-line/60 dark:border-tk-gold/50 text-[12.5px] text-[#666666] dark:text-white/60">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string };

export function AuthField({ label, error, hint, id, ...input }: FieldProps) {
  const fieldId = id ?? input.name;
  return (
    <div className="mb-5">
      <label htmlFor={fieldId} className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[#666666] dark:text-[#A09D96] mb-2">
        {label}
      </label>
      <input
        id={fieldId}
        {...input}
        aria-invalid={error ? true : undefined}
        className={`w-full px-3.5 py-3 border bg-white dark:bg-[#141318] text-[14px] text-tk-ink dark:text-white outline-none transition-colors rounded-none ${
          error ? 'border-rose-500' : 'border-tk-gold-line dark:border-tk-gold/50 focus:border-tk-accent dark:focus:border-tk-accent-night'
        }`}
      />
      {error ? (
        <p className="mt-1.5 text-[12px] text-rose-600 dark:text-rose-400">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-[#666666] dark:text-white/60">{hint}</p>
      ) : null}
    </div>
  );
}

export function AuthButton({ children, busy, ...rest }: { children: ReactNode; busy?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      disabled={busy || rest.disabled}
      {...rest}
      className="w-full py-3.5 bg-tk-ink hover:bg-tk-accent dark:bg-tk-gold dark:hover:bg-tk-accent-night text-white dark:text-tk-night text-[12px] font-semibold uppercase tracking-[0.18em] transition-colors disabled:opacity-60 disabled:cursor-wait"
    >
      {busy ? 'Please wait…' : children}
    </button>
  );
}

/** "Continue with Google", then an "or" line above the email form. */
export function GoogleSignIn({ next, label, or, onError }: { next: string; label: string; or: string; onError: (message: string) => void }) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await signInWithGoogle(next); // the page leaves for Google on success
    } catch (err) {
      onError(toFriendlyError(err));
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="w-full py-3 flex items-center justify-center gap-3 border border-[#C4C1B9] dark:border-white/30 hover:border-tk-ink dark:hover:border-white text-[13px] font-medium transition-colors disabled:opacity-60 disabled:cursor-wait"
      >
        <svg aria-hidden="true" viewBox="0 0 48 48" className="w-[18px] h-[18px] shrink-0">
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
        </svg>
        {busy ? 'Please wait…' : label}
      </button>
      <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#5F5F5F] dark:text-white/50">
        <span className="h-px flex-1 bg-current opacity-30" />
        {or}
        <span className="h-px flex-1 bg-current opacity-30" />
      </div>
    </>
  );
}

/** Customers moved from the old website have no password yet: point them to set one. */
export function OldCustomerNote({ hint, link, to }: { hint: string; link: string; to: string }) {
  return (
    <p className="mb-5 text-[12.5px] leading-relaxed text-[#5F5F5F] dark:text-white/60">
      {hint}{' '}
      <Link to={to} className="text-tk-ink dark:text-white underline underline-offset-4 hover:text-tk-accent">
        {link}
      </Link>
    </p>
  );
}

export function FormMessage({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`mb-5 px-3.5 py-3 text-[12.5px] border ${
        kind === 'error'
          ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
      }`}
    >
      {children}
    </div>
  );
}
