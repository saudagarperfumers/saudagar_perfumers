import { useEffect, useState } from 'react';
import ServiceDown from './ServiceDown';

const STUCK_MS = 15_000;

/**
 * The one loading screen for a shop page: the logo and a fine gold line, nothing else. While it is on the page the
 * footer is hidden (`data-page-loading` in index.css), so a slow page never shows the footer first. A request that
 * hangs, or no connection, turns into "We can't reach the shop" instead of a blank screen.
 * It starts behind the header (60/68 px), so the logo stays in the middle and does not jump from index.html's copy.
 */
export default function PageLoader({ dark = false }: { dark?: boolean }) {
  const [stuck, setStuck] = useState(() => navigator.onLine === false);
  useEffect(() => {
    const t = window.setTimeout(() => setStuck(true), STUCK_MS);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div data-page-loading="" className="w-full -mt-[60px] sm:-mt-[68px]">
      {stuck ? (
        // A request that is still hanging can't be asked again, so this one reloads the page.
        <ServiceDown onRetry={() => window.location.reload()} />
      ) : (
        <div role="status" aria-label="Loading" className={`page-loader ${dark ? 'page-loader-dark' : ''}`}>
          <span className="page-loader-logo" />
          <span className="page-loader-line" />
        </div>
      )}
    </div>
  );
}
