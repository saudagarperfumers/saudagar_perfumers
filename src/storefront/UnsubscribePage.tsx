import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { supabase } from '../lib/supabase';
import { useSEO } from '../lib/seo';
import { toFriendlyError } from '../lib/errors';
import { useGo } from '../cms/useSite';
import { paths } from '../app/paths';

/** /unsubscribe/?u=… from the bottom of campaign emails. It asks first: some mail apps open every link by themselves. */
export default function UnsubscribePage() {
  useSEO({ title: 'Unsubscribe', noindex: true });
  const go = useGo();
  const token = useSearchParams()[0].get('u') ?? '';
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'unknown'>(/^[0-9a-f-]{36}$/i.test(token) ? 'ask' : 'unknown');
  const [error, setError] = useState('');

  const confirm = async () => {
    setState('busy');
    setError('');
    const { data, error: err } = await supabase.rpc('email_unsubscribe', { p_token: token });
    if (err) {
      setError(toFriendlyError(err));
      setState('ask');
    } else setState(data ? 'done' : 'unknown');
  };

  const text = {
    ask: 'You will stop getting news and offers from us by email. Emails about your own orders still arrive.',
    busy: 'You will stop getting news and offers from us by email. Emails about your own orders still arrive.',
    done: 'You are unsubscribed. If you change your mind, add your email under Stay in touch at the bottom of any page.',
    unknown: 'This unsubscribe link is not complete. Open it again from the email, or contact us and we will remove you.',
  }[state];

  return (
    <section className="max-w-xl mx-auto min-h-[60vh] px-4 sm:px-8 py-20 sm:py-28">
      <h1 className="text-[28px] sm:text-[34px] font-normal tracking-[-0.015em]">{state === 'done' ? 'You are unsubscribed' : 'Unsubscribe from our emails'}</h1>
      <p role="status" className="mt-4 mb-8 text-[15px] leading-relaxed text-[#4A4A4A] dark:text-white/70">{text}</p>
      {error && <p role="alert" className="mb-4 text-[13px] text-rose-600 dark:text-rose-400">{error}</p>}
      <button
        type="button"
        disabled={state === 'busy'}
        onClick={state === 'ask' ? confirm : () => go({ type: 'path', value: state === 'unknown' ? paths.page('contact-us') : paths.shop })}
        className="px-8 py-3.5 bg-tk-ink hover:bg-tk-accent text-white dark:bg-tk-gold dark:text-tk-night text-[13px] font-semibold rounded-[2px] disabled:opacity-60"
      >
        {{ ask: 'Unsubscribe', busy: 'Please wait…', done: 'Back to the shop', unknown: 'Contact us' }[state]}
      </button>
    </section>
  );
}
