import { Suspense } from 'react';
import { buildSuggestions } from '../utils/aiInsight';
import { snapshotsEnabled } from '../utils/snapshots';
import Bars from './Bars';
import Insight, { InsightFallback } from './Insight';
import MonthBars from './MonthBars';
import RepoTable from './RepoTable';
import SaveButton from './SaveButton';
import SearchForm from './SearchForm';
import ShareMenu from './ShareMenu';
import YearDial from './YearDial';

const n = (v) => Number(v || 0).toLocaleString('en-US');

function website(blog) {
  if (!blog) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(blog) ? blog : `https://${blog}`);
    return { href: url.href, label: url.hostname.replace(/^www\./, '') };
  } catch {
    return null;
  }
}

export default function Report({ data, snapshotDate }) {
  const { profile, stats, activity, topLanguages, repositories } = data;
  const real = activity.source === 'contributions';
  const site = website(profile.blog);
  const languages = Object.entries(topLanguages);
  const languageTotal = languages.reduce((sum, [, count]) => sum + count, 0);
  const suggestions = snapshotDate ? [] : buildSuggestions(data);
  const facts = [
    ['Stars', stats.stars], ['Followers', profile.followers], ['Public repositories', stats.repos], ['Forks', stats.forks],
    real ? ['Longest streak', stats.longestStreak, stats.longestStreak === 1 ? 'day' : 'days'] : ['Pushed in 90 days', stats.activeRepos90d],
  ];

  return (
    <>
      <section className="on-sky bg-sky pb-10 pt-8 text-sky-text">
        <div className="wrap">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_460px] lg:gap-16">
            <div className="min-w-0">
              <img src={profile.avatar_url} alt="" width={72} height={72} className="rounded-full" />
              <h1 className="title mt-6">{profile.name || profile.login}</h1>
              <p className="mt-3 text-lg">
                <a href={profile.html_url} target="_blank" rel="noopener noreferrer" className="underline decoration-sky-control underline-offset-4 hover:decoration-sky-text">@{profile.login}</a>
                <span className="text-sky-muted"> joined GitHub in {new Date(profile.created_at).getUTCFullYear()}</span>
              </p>
              {profile.bio && <p className="mt-4 max-w-[55ch] break-words text-lg">{profile.bio}</p>}
              {(profile.location || profile.company || site) && (
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sky-muted">
                  {profile.location && <li>{profile.location}</li>}
                  {profile.company && <li>{profile.company}</li>}
                  {site && <li><a href={site.href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4 hover:text-sky-text">{site.label}</a></li>}
                </ul>
              )}
              {snapshotDate ? (
                <p className="mt-7">
                  Snapshot from {new Date(snapshotDate).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })}.{' '}
                  <a href={`/u/${profile.login}`} className="font-medium underline underline-offset-4">See the current report</a>
                </p>
              ) : (
                <div className="mt-7 flex flex-wrap gap-2">
                  <ShareMenu data={data} canSnapshot={snapshotsEnabled()} />
                  <SaveButton login={profile.login} />
                </div>
              )}
            </div>
            <div className="mx-auto w-full max-w-[460px]">
              <YearDial
                days={activity.days}
                total={stats.total}
                unit={real ? 'contribution' : 'repository'}
                verb={real ? '' : 'last pushed'}
                caption={
                  real
                    ? `Each spoke is a week. Active in ${stats.activeWeeks} of ${stats.weeks}.`
                    : 'Showing the day each repository was last pushed. Full contribution history needs a GitHub token or sign-in.'
                }
              />
            </div>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-sky-line pt-6 sm:grid-cols-3 lg:grid-cols-5">
            {facts.map(([label, value, unit]) => (
              <div key={label}>
                <dt className="text-sm text-sky-muted">{label}</dt>
                <dd className="mt-1 font-display text-3xl font-medium tabular-nums">{n(value)}{unit && <span className="text-base font-normal text-sky-muted"> {unit}</span>}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="wrap space-y-16 py-16">
        {snapshotDate ? <InsightFallback data={data} /> : (
          <Suspense fallback={<InsightFallback data={data} />}><Insight data={data} /></Suspense>
        )}

        <div className="grid gap-4 lg:grid-cols-[5fr_3fr]">
          <section className="card">
            <h2 className="mb-6">{real ? 'Contributions by month' : 'Last pushes by month'}</h2>
            <MonthBars days={activity.days} unit={real ? 'Contributions' : 'Repositories'} />
          </section>
          <section className="card">
            <h2 className="mb-6">Languages</h2>
            {languages.length ? (
              <Bars lead rows={languages.slice(0, 6).map(([label, count]) => ({ label, value: `${count} ${count === 1 ? 'repo' : 'repos'}`, ratio: count / languageTotal }))} />
            ) : (
              <p className="text-muted">GitHub has not detected a language in these repositories.</p>
            )}
          </section>
        </div>

        <div className={`grid gap-12 lg:gap-16 ${suggestions.length ? 'lg:grid-cols-2' : ''}`}>
          <section>
            <h2>Activity score</h2>
            <p className="mt-3 font-display text-6xl font-medium tabular-nums tracking-[-0.03em] text-lit">{stats.score}<span className="text-xl tracking-normal text-muted"> out of 100</span></p>
            <p className="mb-8 mt-3 text-muted">A rough guide from public data. It says nothing about code quality.</p>
            <Bars rows={stats.scoreParts.map((p) => ({ label: p.label, value: `${p.points} of ${p.max}`, ratio: p.points / p.max, detail: p.detail }))} />
          </section>
          {suggestions.length > 0 && (
            <section>
              <h2>Ways to improve this profile</h2>
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {suggestions.map((s) => (
                  <li key={s.title} className="py-5">
                    <h3 className="font-medium">{s.title}</h3>
                    <p className="mt-1 max-w-[55ch] text-muted">{s.detail}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section>
          <h2>Repositories</h2>
          <p className="mb-6 mt-2 text-muted">
            {stats.reposAnalyzed < stats.repos ? `Based on the ${n(stats.reposAnalyzed)} most recently pushed of ${n(stats.repos)}. ` : ''}
            Tick two to four to compare them side by side.
          </p>
          <RepoTable repos={repositories} login={profile.login} />
        </section>

        {!snapshotDate && (
          <section className="on-sky rounded-2xl border border-sky-line bg-sky-raised p-6 text-sky-text sm:p-10">
            <div className="grid items-end gap-6 md:grid-cols-2">
              <h2 className="text-3xl tracking-tight">Compare {profile.login} with someone</h2>
              <SearchForm against={profile.login} label="Other GitHub username" action="Compare" />
            </div>
          </section>
        )}
      </div>
    </>
  );
}
