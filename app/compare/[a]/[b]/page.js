import Link from 'next/link';
import Problem from '../../../components/Problem';
import YearDial from '../../../components/YearDial';
import { loadAnalysis } from '../../../utils/analysis';
import { authConfigured, getSession } from '../../../utils/auth';
import { compareProfiles } from '../../../utils/compare';

export async function generateMetadata({ params }) {
  const { a, b } = await params;
  return { title: `${a} and ${b} compared` };
}

const n = (v) => v.toLocaleString('en-US');

function Row({ value, max, name, color }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-3 flex-1">
        <div className={`h-full rounded-r ${color}`} style={{ width: `${(value / max) * 100}%`, minWidth: value ? 3 : 0 }} title={`${name}: ${n(value)}`} />
      </div>
      <span className="w-20 text-right tabular-nums"><span className="sr-only">{name}: </span>{n(value)}</span>
    </div>
  );
}

function Legend({ names }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
      {names.map((name, i) => (
        <li key={name} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-sm ${i ? 'bg-series-b' : 'bg-series-a'}`} aria-hidden="true" />{name}</li>
      ))}
    </ul>
  );
}

function Pair({ label, a, b, max, names }) {
  return (
    <li className="grid gap-2 border-b border-line py-4 sm:grid-cols-[240px_1fr] sm:items-center">
      <h3 className="text-base font-semibold">{label}</h3>
      <div className="space-y-[2px]">
        <Row max={max} value={a} name={names[0]} color="bg-series-a" />
        <Row max={max} value={b} name={names[1]} color="bg-series-b" />
      </div>
    </li>
  );
}

export default async function ComparePage({ params }) {
  const { a, b } = await params;
  const [left, right] = await Promise.all([loadAnalysis(a), loadAnalysis(b)]);
  const failed = left.error ? [left.error, a] : right.error ? [right.error, b] : null;
  if (failed) return <Problem code={failed[0]} username={failed[1]} canSignIn={authConfigured() && !(await getSession())} />;

  const pair = [left.data, right.data];
  const names = pair.map((d) => d.profile.login);
  const metrics = compareProfiles(...pair);
  const wins = [metrics.filter((m) => m.leader === 'a').length, metrics.filter((m) => m.leader === 'b').length];
  const verdict = wins[0] === wins[1] ? `Even: each leads on ${wins[0]} of ${metrics.length} measures.`
    : `${names[wins[0] > wins[1] ? 0 : 1]} leads on ${Math.max(...wins)} of ${metrics.length} measures.`;
  const languages = [...new Set(pair.flatMap((d) => Object.keys(d.topLanguages)))]
    .map((l) => ({ label: l, a: pair[0].topLanguages[l] || 0, b: pair[1].topLanguages[l] || 0 }))
    .sort((x, y) => y.a + y.b - x.a - x.b)
    .slice(0, 8);
  const languageMax = Math.max(1, ...languages.flatMap((l) => [l.a, l.b]));

  return (
    <>
      <section className="on-sky bg-sky pb-14 pt-6 text-sky-text">
        <div className="wrap">
          <h1 className="break-words text-4xl font-extrabold tracking-tight sm:text-5xl">{names[0]} and {names[1]}</h1>
          <p className="mt-3 text-lg text-sky-muted">{verdict}</p>
          <div className="mt-8 grid gap-10 sm:grid-cols-2">
            {pair.map((d) => {
              const real = d.activity.source === 'contributions';
              return (
                <div key={d.profile.login} className="mx-auto w-full max-w-[380px]">
                  <YearDial days={d.activity.days} total={d.stats.total} unit={real ? 'contribution' : 'repository'} verb={real ? '' : 'last pushed'}  />
                  <Link href={`/u/${d.profile.login}`} className="mt-3 flex items-center justify-center gap-3 text-lg font-bold underline decoration-sky-muted underline-offset-4 hover:decoration-star">
                    <img src={d.profile.avatar_url} alt="" width={32} height={32} className="rounded-full" />
                    {d.profile.name || d.profile.login}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <div className="wrap space-y-16 py-14">
        <section>
          <h2>Side by side</h2>
          <Legend names={names} />
          <ul className="mt-4 border-t border-line">
            {metrics.map((m) => <Pair key={m.label} {...m} max={m.label === 'Activity score' ? 100 : Math.max(1, m.a, m.b)} names={names} />)}
          </ul>
        </section>
        {languages.length > 0 && (
          <section>
            <h2>Repositories by language</h2>
            <Legend names={names} />
            <ul className="mt-4 border-t border-line">
              {languages.map((l) => <Pair key={l.label} {...l} max={languageMax} names={names} />)}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
