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
        <Link href="/" className="font-display text-xl font-extrabold tracking-tight">DevScope</Link>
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
