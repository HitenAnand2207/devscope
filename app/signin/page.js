import Link from 'next/link';
import { redirect } from 'next/navigation';
import { authConfigured, getSession } from '../utils/auth';
import { safeReturnTo } from '../utils/session';

export const metadata = { title: 'Sign in' };

const ERRORS = {
  denied: 'You cancelled at GitHub, so you are not signed in.',
  expired: 'That sign-in link expired. Start again below.',
  failed: 'GitHub did not complete the sign-in. Try again in a minute.',
};

export default async function SignIn({ searchParams }) {
  const params = await searchParams;
  const returnTo = safeReturnTo(params.returnTo);
  if (await getSession()) redirect(returnTo);

  return (
    <section className="on-sky bg-sky pb-20 pt-10 text-sky-text">
      <div className="wrap">
        <div className="max-w-xl">
          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight">Sign in with GitHub</h1>
          {Object.hasOwn(ERRORS, params.error || '') && <p role="alert" className="mt-6 rounded-lg border border-star p-4 text-star">{ERRORS[params.error]}</p>}
          <p className="mt-5 text-lg">Signing in is optional. It gives you your own GitHub request limit, full contribution history, and one-click access to your report.</p>
          <p className="mt-4 text-sky-muted">DevScope asks for no permissions beyond public information. It cannot see private code or change anything. Your session lasts up to eight hours and is stored only in an encrypted cookie.</p>
          {authConfigured() ? (
            // A plain link: this route redirects to github.com.
            <a href={`/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`} className="btn btn-star mt-8 min-h-[48px] px-6">Continue to GitHub</a>
          ) : (
            <p className="mt-8 rounded-lg border border-sky-line p-4">
              Sign-in is not set up on this copy of DevScope. Add GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and SESSION_SECRET as described in HOSTING.md.{' '}
              <Link href="/" className="font-semibold text-star underline underline-offset-4">Continue without signing in</Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
