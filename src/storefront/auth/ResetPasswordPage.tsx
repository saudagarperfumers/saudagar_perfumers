import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../lib/auth';
import { toFriendlyError } from '../../lib/errors';
import { AuthButton, AuthField, AuthLayout, FormMessage } from './AuthLayout';
import { passwordRule } from './passwordRule';
import { paths } from '../../app/paths';

const KEPT = 'sp-reset-code';

/**
 * The one-time code from the reset email (…/reset-password/#reset=…). It leaves the address bar at once, so analytics
 * and shared screenshots never see it, and is kept for this tab so a refresh doesn't lose it.
 */
function takeCode(): string {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const code = hash.get('reset') ?? '';
  if (code) sessionStorage.setItem(KEPT, code);
  // An older kind of link that Supabase already refused must not fall back to whoever is signed in here.
  if (hash.get('error_code') || hash.get('error')) sessionStorage.setItem(KEPT, 'expired');
  if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
  return sessionStorage.getItem(KEPT) ?? '';
}

/** Reached from the reset email. The code is only used when the form is sent: mail apps that open links to scan
 *  them can't use it up. */
export default function ResetPasswordPage() {
  const { updatePassword, redeemResetCode, user, loading } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState(takeCode);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const keep = (next: string) => {
    if (next) sessionStorage.setItem(KEPT, next);
    else sessionStorage.removeItem(KEPT);
    setCode(next);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const checked = passwordRule.safeParse(password);
    if (!checked.success) return setError(checked.error.issues[0].message);
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      if (code) {
        try {
          await redeemResetCode(code);
        } catch (err) {
          if ((err as { code?: string }).code !== 'otp_expired') throw err;
          keep('expired');
          return;
        }
        // Used up now, but this person is signed in: a refused password can simply be tried again.
        keep('');
      }
      await updatePassword(password);
      navigate(paths.account, { replace: true });
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout eyebrow="You will be signed in once it is saved." title="Choose a new password">
      {code === 'expired' || (!code && !loading && !user) ? (
        <FormMessage kind="error">
          This reset link has expired, was already used, or a newer one was sent. Only the link in the latest email works.{' '}
          <Link to={paths.forgotPassword} onClick={() => sessionStorage.removeItem(KEPT)} className="underline underline-offset-4">
            Send me a new link
          </Link>
        </FormMessage>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          {error && <FormMessage kind="error">{error}</FormMessage>}
          {!code && user?.email && <p className="mb-5 text-[13px] text-[#5F5F5F] dark:text-white/60">For {user.email}</p>}
          <AuthField label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters, with letters and numbers." value={password} onChange={(e) => setPassword(e.target.value)} />
          <AuthField label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <AuthButton busy={busy || (!code && loading)}>Save password</AuthButton>
        </form>
      )}
    </AuthLayout>
  );
}
