import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { z } from 'zod';
import { useAuth } from '../../lib/auth';
import { toFriendlyError } from '../../lib/errors';
import { AuthButton, AuthField, AuthLayout, FormMessage } from './AuthLayout';
import { paths } from '../../app/paths';

/** Supabase accepts one request per address a minute. */
const WAIT = 60;

export default function ForgotPasswordPage() {
  const { sendReset } = useAuth();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    setError('');
    if (!z.string().trim().email().safeParse(email).success) {
      setError(email.trim() ? 'Enter a valid email address.' : 'Enter the email you signed up with.');
      return;
    }
    setBusy(true);
    try {
      await sendReset(email);
      setSent(true);
      setWait(WAIT);
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="We will email you a link to set a new one."
      title="Reset your password"
      footer={
        <Link to={paths.login()} className="text-tk-ink dark:text-white underline underline-offset-4 hover:text-tk-accent">
          Back to sign in
        </Link>
      }
    >
      {error && <FormMessage kind="error">{error}</FormMessage>}
      {sent ? (
        <>
          {/* The same answer whether or not the account exists, so nobody can find out who shops here. */}
          <FormMessage kind="success">If an account exists for {email.trim()}, a reset link is on its way. It works for one hour.</FormMessage>
          <ul className="mb-6 list-disc pl-5 space-y-1.5 text-[13px] leading-relaxed text-[#5F5F5F] dark:text-white/60">
            <li>Nothing after a few minutes? Look in Spam and Promotions.</li>
            <li>Use the link in the latest email; earlier ones stop working.</li>
            <li>
              Ordered without an account? <Link to={paths.register} className="underline underline-offset-4">Create one</Link> with the same email.
            </li>
          </ul>
          <AuthButton type="button" onClick={() => send()} busy={busy} disabled={wait > 0}>
            {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
          </AuthButton>
          <button type="button" onClick={() => { setSent(false); setError(''); }} className="mt-4 text-[13px] underline underline-offset-4">
            Use a different email
          </button>
        </>
      ) : (
        <form onSubmit={send} noValidate>
          <AuthField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <AuthButton busy={busy}>Send reset link</AuthButton>
        </form>
      )}
    </AuthLayout>
  );
}
