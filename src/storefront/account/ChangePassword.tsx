import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../lib/auth';
import { toFriendlyError } from '../../lib/errors';
import { paths } from '../../app/paths';
import { AuthField, FormMessage } from '../auth/AuthLayout';
import { passwordRule } from '../auth/passwordRule';

const EMPTY = { current: '', next: '', confirm: '' };

/** My account → Personal details → Change password. Asks for the current one, so a phone left open is not enough. */
export default function ChangePassword() {
  const { user, checkPassword, updatePassword } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<typeof EMPTY>>({});
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const field = (name: keyof typeof EMPTY) => ({
    value: form[name],
    error: errors[name],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const rule = passwordRule.safeParse(form.next);
    const found: Partial<typeof EMPTY> = {};
    if (!form.current) found.current = 'Enter your current password.';
    if (!rule.success) found.next = rule.error.issues[0].message;
    else if (form.next === form.current) found.next = 'Your new password must be different from the current one.';
    if (form.next !== form.confirm) found.confirm = "The two passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      if (!(await checkPassword(form.current))) {
        setErrors({ current: 'That is not your current password.' });
        return;
      }
      await updatePassword(form.next);
      setForm(EMPTY);
      setMessage({ kind: 'success', text: 'Password changed. Your other devices have been signed out.' });
    } catch (err) {
      setMessage({ kind: 'error', text: toFriendlyError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="pt-8 border-t border-tk-gold-line/60 dark:border-tk-gold/50" aria-labelledby="change-password">
      <h2 id="change-password" className="text-[17px] font-medium mb-5">Change password</h2>
      {message && <FormMessage kind={message.kind}>{message.text}</FormMessage>}
      <form onSubmit={onSubmit} noValidate>
        {/* Lets password managers save the new password against the right account. */}
        <input type="email" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
        <AuthField label="Current password" id="cp-current" type="password" autoComplete="current-password" {...field('current')} />
        <AuthField label="New password" id="cp-next" type="password" autoComplete="new-password" hint="At least 8 characters, with letters and numbers." {...field('next')} />
        <AuthField label="Confirm new password" id="cp-confirm" type="password" autoComplete="new-password" {...field('confirm')} />
        <button
          type="submit"
          disabled={busy}
          className="px-6 py-2.5 bg-tk-ink text-white dark:bg-white dark:text-tk-night text-[12px] uppercase tracking-wider rounded-[2px] cursor-pointer font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          {busy ? 'Saving…' : 'Change password'}
        </button>
      </form>
      <p className="mt-5 text-[13px] leading-relaxed text-[#5F5F5F] dark:text-white/60">
        Forgot it, or always signed in with Google?{' '}
        <Link to={`${paths.forgotPassword}?email=${encodeURIComponent(user?.email ?? '')}`} className="text-tk-ink dark:text-white underline underline-offset-4">
          Get a link by email
        </Link>{' '}
        to set a new one.
      </p>
    </section>
  );
}
