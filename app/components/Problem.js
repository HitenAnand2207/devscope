import Link from 'next/link';
import SearchForm from './SearchForm';

const COPY = {
  not_found: (who) => [`No GitHub account called ${who}`, 'Check the spelling, or try another username.'],
  private: (who) => [`${who}’s profile is private`, 'They have hidden their activity on GitHub, so DevScope can’t give results for this account.'],
  rate_limited: () => ['GitHub’s hourly limit is used up', 'It resets within the hour. Signing in gives you your own, much larger limit.'],
  unavailable: () => ['GitHub is not responding', 'This is usually brief. Reload the page in a minute.'],
};

export default function Problem({ code, username, canSignIn }) {
  const [title, detail] = COPY[code](username);
  return (
    <section className="on-sky bg-sky pb-20 pt-12 text-sky-text">
      <div className="wrap">
        <h1 className="max-w-2xl break-words text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg text-sky-muted">{detail}</p>
        {code === 'private' && (
          <p className="mt-4 max-w-[62ch] text-sky-muted">
            Is this you? In your{' '}
            <a href="https://github.com/settings/profile" className="font-semibold text-sky-text underline decoration-sky-muted underline-offset-4 hover:decoration-star">GitHub profile settings</a>,
            untick “Make profile private and hide activity”, then reload this page in a minute.
          </p>
        )}
        {code === 'rate_limited' && canSignIn && <Link href={`/signin?returnTo=/u/${username}`} className="btn btn-star mt-6">Sign in with GitHub</Link>}
        <div className="mt-8 max-w-xl"><SearchForm /></div>
      </div>
    </section>
  );
}
