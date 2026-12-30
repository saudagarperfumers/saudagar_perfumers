import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../lib/auth';
import { toFriendlyError } from '../../lib/errors';
import { safeNext } from '../../lib/nav';
import { AuthButton, AuthField, AuthLayout, FormMessage, GoogleSignIn, OldCustomerNote } from './AuthLayout';
import { paths } from '../../app/paths';
import { useShopWords } from '../../cms/shopWords';

export default function LoginPage({ admin = false }: { admin?: boolean }) {
  const { signIn, user, loading } = useAuth();
  const words = useShopWords();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get('next'), admin ? '/admin' : paths.account);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to={next} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const nextQuery = params.get('next') ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <AuthLayout
      eyebrow={admin ? 'For the shop team only.' : 'Welcome back to Saudagar Perfumers.'}
      title={admin ? 'Sign in to the admin' : 'Sign in'}
      footer={
        admin ? null : (
          <>
            New to Saudagar?{' '}
            <Link to={`${paths.register}${nextQuery}`} className="text-tk-ink dark:text-white underline underline-offset-4 hover:text-tk-accent">
              Create an account
            </Link>
          </>
        )
      }
    >
      {!admin && <GoogleSignIn next={next} label={words.google_button} or={words.auth_or} onError={setError} />}
      <form onSubmit={onSubmit} noValidate>
        {error && <FormMessage kind="error">{error}</FormMessage>}
        {!admin && <OldCustomerNote hint={words.old_customer_hint} link={words.old_customer_link} to={paths.forgotPassword} />}
        <AuthField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <AuthField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex justify-end -mt-2 mb-6">
          <Link to={paths.forgotPassword} className="text-[13.5px] text-[#5F5F5F] dark:text-white/70 hover:text-tk-accent underline-offset-4 hover:underline">
            Forgot password?
          </Link>
        </div>
        <AuthButton busy={busy}>Sign in</AuthButton>
      </form>
    </AuthLayout>
  );
}
