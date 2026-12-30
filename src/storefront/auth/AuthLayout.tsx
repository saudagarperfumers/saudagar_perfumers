import { useState, type ReactNode, type InputHTMLAttributes } from 'react';
import { Link } from 'react-router';
import { useBlock } from '../../cms/useSite';
import { useAuth } from '../../lib/auth';
import { toFriendlyError } from '../../lib/errors';

/** Sign in, create account and the password pages: the brand picture on one side, the form on the other.
 *  Phones show the form alone. */
export function AuthLayout({ eyebrow, title, children, footer }: { eyebrow: string; title: string; children: ReactNode; footer?: ReactNode }) {
  const loaded = useBlock<Record<string, string>>('brand');
  const brand = loaded || {};
  const picture = brand.auth_image;
  // Its place is kept while the shop's settings load, so the form doesn't jump.
  const split = !loaded || !!picture;
  return (
    <div className={`min-h-[100svh] w-full bg-white dark:bg-tk-night text-tk-ink dark:text-white ${split ? 'lg:grid lg:grid-cols-2' : ''}`}>
      {split && (
        <div className="hidden lg:block h-[100svh] sticky top-0 bg-[#2B2620]">
          {picture && <img src={picture} alt="" fetchPriority="high" className="w-full h-full object-cover object-[32%_50%]" />}
        </div>
      )}
      <div className="flex flex-col lg:min-h-[100svh]">
        <header className="px-5 sm:px-10 pt-5 lg:pt-8 flex items-center justify-between gap-4">
          <Link to="/" aria-label={`${brand.name || 'Saudagar Perfumers'} home`}>
            <img src={brand.logo_light_bg || '/images/saudagar_logo_black.png'} alt={brand.name || ''} className="h-8 sm:h-9 w-auto object-contain dark:hidden block" />
            <img src={brand.logo_dark_bg || '/images/saudagar_logo_gold.png'} alt={brand.name || ''} className="h-8 sm:h-9 w-auto object-contain hidden dark:block" />
          </Link>
          <Link to="/" className="inline-flex items-center h-11 text-[13px] text-[#5F5F5F] dark:text-white/70 hover:text-tk-ink dark:hover:text-white underline-offset-4 hover:underline">
            Continue shopping
          </Link>
        </header>
        <main className="flex-1 flex items-start lg:items-center justify-center px-5 sm:px-10 py-8 lg:py-12">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[28px] sm:text-[34px] font-normal leading-tight tracking-[-0.015em] normal-case">{title}</h1>
            <p className="mt-2 mb-8 text-[14px] text-[#5F5F5F] dark:text-white/70">{eyebrow}</p>
            {children}
            {footer && <div className="mt-8 text-[14px] text-[#5F5F5F] dark:text-white/70">{footer}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string };

export function AuthField({ label, error, hint, id, type, ...input }: FieldProps) {
  const fieldId = id ?? input.name;
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  return (
    <div className="mb-5">
      <label htmlFor={fieldId} className="block text-[13.5px] font-medium text-tk-ink dark:text-white/90 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          {...input}
          type={secret && shown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${fieldId}-note` : undefined}
          className={`w-full h-12 px-3.5 border bg-white dark:bg-white/[0.05] text-[16px] sm:text-[15px] text-tk-ink dark:text-white outline-none transition-colors rounded-[2px] ${secret ? 'pr-16' : ''} ${
            error ? 'border-rose-500' : 'border-[#C4C1B9] dark:border-white/25 focus:border-tk-accent dark:focus:border-tk-gold'
          }`}
        />
        {secret && (
          <button type="button" aria-controls={fieldId} aria-pressed={shown} onClick={() => setShown(!shown)} className="absolute right-0 inset-y-0 px-4 text-[13px] text-[#5F5F5F] dark:text-white/70 hover:text-tk-ink dark:hover:text-white">
            {shown ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={`${fieldId}-note`} className={`mt-1.5 text-[13px] ${error ? 'text-rose-600 dark:text-rose-400' : 'text-[#5F5F5F] dark:text-white/65'}`}>{error || hint}</p>
      )}
    </div>
  );
}

export function AuthButton({ children, busy, ...rest }: { children: ReactNode; busy?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      disabled={busy || rest.disabled}
      {...rest}
      className="w-full h-12 rounded-[2px] bg-tk-ink hover:bg-tk-accent dark:bg-tk-gold dark:hover:bg-tk-accent-night text-white dark:text-tk-night text-[15px] font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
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
        className="w-full h-12 rounded-[2px] flex items-center justify-center gap-3 border border-[#C4C1B9] dark:border-white/25 hover:border-tk-ink dark:hover:border-white text-[15px] font-medium transition-colors disabled:opacity-60 disabled:cursor-wait"
      >
        <svg aria-hidden="true" viewBox="0 0 48 48" className="w-[18px] h-[18px] shrink-0">
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
        </svg>
        {busy ? 'Please wait…' : label}
      </button>
      <div className="my-6 flex items-center gap-3 text-[13px] text-[#5F5F5F] dark:text-white/65">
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
    <p className="mb-5 text-[13.5px] leading-relaxed text-[#5F5F5F] dark:text-white/70">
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
      className={`mb-5 px-3.5 py-3 text-[14px] border ${
        kind === 'error'
          ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
      }`}
    >
      {children}
    </div>
  );
}
