import Link from 'next/link';
import { redirect } from 'next/navigation';
import HomeLists from './components/HomeLists';
import SearchForm from './components/SearchForm';
import YearDial from './components/YearDial';
import { exampleYear } from './utils/exampleYear';
import { cleanUsername } from './utils/username';

export default async function Home({ searchParams }) {
  // Links shared from the earlier version of the site keep working.
  const params = await searchParams;
  const first = cleanUsername(params.user || params.compare);
  const second = cleanUsername(params.vs);
  if (first && second) redirect(`/compare/${first}/${second}`);
  if (first) redirect(`/u/${first}`);

  const days = exampleYear();
  return (
    <>
      <section className="on-sky overflow-hidden bg-sky text-sky-text">
        <div className="wrap grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[1fr_1.05fr] lg:pb-20">
          <div>
            <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">See a year of GitHub work at a glance</h1>
            <p className="mt-5 max-w-[46ch] text-lg text-sky-muted">
              Enter a username to see when they contribute, what they build with, and which projects people use.
            </p>
            <div className="mt-8 max-w-lg"><SearchForm shortcut /></div>
            <p className="mt-5 text-sky-muted">
              Or open{' '}
              {['torvalds', 'gaearon', 'sindresorhus'].map((u, i) => (
                <span key={u}>
                  {i === 1 ? ', ' : i === 2 ? ' or ' : ''}
                  <Link href={`/u/${u}`} prefetch={false} className="font-semibold text-sky-text underline decoration-sky-muted underline-offset-4 hover:decoration-star">{u}</Link>
                </span>
              ))}
            </p>
          </div>
          <div className="mx-auto w-full max-w-[560px]">
            <YearDial days={days} total={days.reduce((s, d) => s + d.count, 0)} caption="An example year. Each spoke is a week, and brighter days had more contributions." />
          </div>
        </div>
      </section>
      <div className="wrap py-14"><HomeLists /></div>
    </>
  );
}
