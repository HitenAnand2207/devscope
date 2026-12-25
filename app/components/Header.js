import Link from 'next/link';
import { authConfigured, getSession } from '../utils/auth';
import Popover from './Popover';
import ThemeToggle from './ThemeToggle';

export default async function Header() {
  const session = await getSession();
  const showSignIn = authConfigured() || process.env.NODE_ENV !== 'production';

  return (
    <header className="on-sky bg-sky text-sky-text">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex min-h-[44px] items-center gap-2.5 font-display text-lg font-medium">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" strokeWidth="4" aria-hidden="true">
            <circle cx="11" cy="11" r="8" className="stroke-sky-control" />
            <path d="M11 3a8 8 0 0 1 8 8" className="stroke-star" />
          </svg>
          DevScope</Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session ? (
            <Popover
              className="btn btn-sky"
              label={
                <>
                  <img src={session.avatar} alt="" width={24} height={24} className="rounded-full" />
                  <span className="max-w-[8rem] truncate">{session.login}</span>
                </>
              }
            >
              <Link href={`/u/${session.login}`} className="menu-item">Your report</Link>
              <form action="/api/auth/logout" method="post">
                <button className="menu-item">Sign out</button>
              </form>
            </Popover>
          ) : (
            showSignIn && <Link href="/signin" className="btn btn-sky">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
