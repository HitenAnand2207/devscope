'use client';
import { useMemo, useState } from 'react';
import { download, reposToCSV } from '../utils/exportUtils';

const PAGE = 10;
const MAX_COMPARE = 4;
const n = (v) => v.toLocaleString('en-US');
const pushed = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : 'Never');

const SORTS = {
  stars: ['Most stars', (a, b) => b.stars - a.stars || b.forks - a.forks],
  pushed: ['Latest push', (a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0)],
  name: ['Name', (a, b) => a.name.localeCompare(b.name)],
};

function Comparison({ repos }) {
  const rows = [
    ['Stars', (r) => r.stars], ['Forks', (r) => r.forks], ['Open issues', (r) => r.issues],
    ['Language', (r) => r.language || 'None'], ['Last push', (r) => pushed(r.pushed_at)], ['Created', (r) => pushed(r.created_at)],
  ];
  return (
    <div className="mb-6 overflow-x-auto rounded-xl bg-panel p-5" role="region" aria-label="Repository comparison" tabIndex={0}>
      <table className="w-full min-w-[480px] text-left">
        <thead>
          <tr><td />{repos.map((r) => <th key={r.id} scope="col" className="px-3 pb-2 font-bold">{r.name}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([label, get]) => {
            const values = repos.map(get);
            const best = label === 'Stars' || label === 'Forks' ? Math.max(...values) : null;
            return (
              <tr key={label} className="border-t border-line">
                <th scope="row" className="py-2 pr-3 font-normal text-muted">{label}</th>
                {values.map((v, i) => (
                  <td key={repos[i].id} className={`px-3 py-2 tabular-nums ${best && v === best ? 'font-bold' : ''}`}>{typeof v === 'number' ? n(v) : v}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function RepoTable({ repos, login }) {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('');
  const [show, setShow] = useState('all');
  const [sort, setSort] = useState('stars');
  const [limit, setLimit] = useState(PAGE);
  const [picked, setPicked] = useState([]);

  const languages = useMemo(() => [...new Set(repos.map((r) => r.language).filter(Boolean))].sort(), [repos]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repos
      .filter(
        (r) =>
          (!q || r.name.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q)) &&
          (!language || r.language === language) &&
          (show === 'all' || (show === 'own' && !r.fork) || (show === 'active' && !r.archived) || (show === 'archived' && r.archived))
      )
      .sort(SORTS[sort][1]);
  }, [repos, query, language, show, sort]);

  if (!repos.length) return <p className="text-muted">No public repositories yet.</p>;
  const pickedRepos = picked.map((id) => repos.find((r) => r.id === id)).filter(Boolean);
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div>
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto]">
        <input className="field w-full" type="search" aria-label="Find a repository" placeholder="Find a repository" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field" aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="">Any language</option>
          {languages.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select className="field" aria-label="Which repositories" value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="all">All repositories</option>
          <option value="own">Without forks</option>
          <option value="active">Not archived</option>
          <option value="archived">Archived only</option>
        </select>
        <select className="field" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button type="button" className="btn btn-line" disabled={!visible.length} onClick={() => download(reposToCSV(visible), `devscope-${login}-repos.csv`, 'text/csv')}>
          Download CSV
        </button>
      </div>

      {picked.length > 0 && (
        <p className="mb-4 flex flex-wrap items-center gap-x-4 text-[15px]" role="status">
          {picked.length === 1 ? 'Select one more repository to compare.' : `Comparing ${picked.length} repositories.`}
          <button type="button" className="link min-h-[44px]" onClick={() => setPicked([])}>Clear selection</button>
        </p>
      )}
      {pickedRepos.length > 1 && <Comparison repos={pickedRepos} />}

      {visible.length === 0 ? (
        <p className="py-8 text-muted">Nothing matches these filters. Try a shorter search or any language.</p>
      ) : (
        <ul className="border-t border-line">
          {visible.slice(0, limit).map((r) => (
            <li key={r.id} className="flex gap-4 border-b border-line py-4">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--accent))]"
                aria-label={`Compare ${r.name}`}
                checked={picked.includes(r.id)}
                disabled={!picked.includes(r.id) && picked.length >= MAX_COMPARE}
                onChange={() => toggle(r.id)}
              />
              <div className="grid min-w-0 flex-1 gap-x-8 gap-y-2 md:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <a href={r.html_url} target="_blank" rel="noopener noreferrer" className="break-words text-lg font-bold hover:text-accent">{r.name}</a>
                  {(r.fork || r.archived) && <span className="ml-2 text-sm text-muted">{[r.fork && 'Fork', r.archived && 'Archived'].filter(Boolean).join(', ')}</span>}
                  {r.description && <p className="mt-0.5 max-w-[70ch] break-words text-muted">{r.description}</p>}
                </div>
                <dl className="flex flex-wrap items-start gap-x-6 text-[15px] md:justify-end md:text-right">
                  <div className="md:w-24"><dt className="sr-only">Language</dt><dd>{r.language || ''}</dd></div>
                  <div className="whitespace-nowrap md:w-28"><dt className="sr-only">Stars</dt><dd className="tabular-nums"><b>{n(r.stars)}</b> {r.stars === 1 ? 'star' : 'stars'}</dd></div>
                  <div className="whitespace-nowrap md:w-24"><dt className="sr-only">Forks</dt><dd className="tabular-nums">{n(r.forks)} {r.forks === 1 ? 'fork' : 'forks'}</dd></div>
                  <div className="md:w-28"><dt className="sr-only">Last push</dt><dd className="text-muted">{pushed(r.pushed_at)}</dd></div>
                </dl>
              </div>
            </li>
          ))}
        </ul>
      )}
      {visible.length > limit && (
        <button type="button" className="btn btn-line mt-5" onClick={() => setLimit(limit + 20)}>
          Show {Math.min(20, visible.length - limit)} more of {visible.length - limit}
        </button>
      )}
    </div>
  );
}
