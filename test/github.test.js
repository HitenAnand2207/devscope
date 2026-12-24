import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  calcActivityStats, calcLanguages, calcMonths, calcProfileCompleteness, calcPushDays, calcScore, calcTotalForks,
  calcTotalStars, calcVelocityStats, groupWeeks, normalizeRepositories,
} from '../app/utils/github';
import { cleanUsername } from '../app/utils/username';

const ago = (days) => new Date(Date.now() - days * 86_400_000).toISOString();
const repos = [
  { id: 1, name: 'a', language: 'JavaScript', stargazers_count: 5, forks_count: 1, pushed_at: ago(0) },
  { id: 2, name: 'b', language: 'Python', stargazers_count: 3, forks_count: 0, pushed_at: ago(40) },
  { id: 3, name: 'c', language: 'JavaScript', stargazers_count: 2, forks_count: 4, pushed_at: ago(200), archived: true },
  { id: 4, name: 'd', language: 'Go', stargazers_count: 0, forks_count: 0, pushed_at: ago(2000), fork: true },
];

afterEach(() => vi.unstubAllGlobals());

describe('derived numbers', () => {
  it('counts languages without forks', () => expect(calcLanguages(repos)).toEqual({ JavaScript: 2, Python: 1 }));
  it('totals stars and forks', () => {
    expect(calcTotalStars(repos)).toBe(10);
    expect(calcTotalForks(repos)).toBe(5);
  });
  it('counts recently pushed and archived repositories', () => {
    expect(calcVelocityStats(repos)).toEqual({ activeRepos30d: 1, activeRepos90d: 2, archivedRepos: 1 });
  });
  it('sorts repositories by stars', () => expect(normalizeRepositories(repos).map((r) => r.name)).toEqual(['a', 'b', 'c', 'd']));
  it('measures profile completeness', () => {
    expect(calcProfileCompleteness({})).toBe(0);
    expect(calcProfileCompleteness({ name: 'x', bio: 'y', location: 'z' })).toBe(50);
  });
});

describe('activity', () => {
  const now = Date.parse('2026-12-24T12:00:00Z'); // a Thursday
  it('buckets pushes into 53 Sunday-first weeks and ignores older ones', () => {
    const days = calcPushDays([{ pushed_at: '2026-12-24T01:00:00Z' }, { pushed_at: '2020-01-01T00:00:00Z' }], now);
    expect(groupWeeks(days)).toHaveLength(53);
    expect(days.at(-1)).toEqual({ date: '2026-12-24', count: 1 });
    expect(calcActivityStats(days).total).toBe(1);
  });
  it('keeps a streak alive when today is still empty', () => {
    const counts = [1, 1, 1, 0, 1, 1, 0];
    const days = counts.map((count, i) => ({ date: `2026-12-${String(6 + i).padStart(2, '0')}`, count }));
    expect(calcActivityStats(days)).toMatchObject({ currentStreak: 2, longestStreak: 3, activeWeeks: 1, weeks: 1 });
  });
  it('totals by month', () => {
    expect(calcMonths([{ date: '2026-01-31', count: 2 }, { date: '2026-02-01', count: 3 }])).toEqual([{ key: '2026-01', total: 2 }, { key: '2026-02', total: 3 }]);
  });
  it('scores between 0 and 100, equal to the sum of its parts', () => {
    const none = calcScore({ activeWeeks: 0, weeks: 53, activeRepos90d: 0, stars: 0, profileCompleteness: 0 });
    const full = calcScore({ activeWeeks: 53, weeks: 53, activeRepos90d: 50, stars: 1e6, profileCompleteness: 100 });
    expect([none.total, full.total]).toEqual([0, 100]);
    expect(full.parts.reduce((s, p) => s + p.points, 0)).toBe(100);
  });
});

describe('usernames', () => {
  it('accepts handles, @handles and profile links', () => {
    expect(['octocat', ' @octocat ', 'https://github.com/octocat/'].map(cleanUsername)).toEqual(['octocat', 'octocat', 'octocat']);
  });
  it('rejects anything that could change the request path', () => {
    for (const bad of ['../user', 'a/b', 'a?b', 'a%2fb', '-a', '', null, 'x'.repeat(40)]) expect(cleanUsername(bad)).toBeNull();
  });
});

describe('expired server token', () => {
  it('retries without the token instead of failing', async () => {
    vi.resetModules();
    vi.stubEnv('GITHUB_TOKEN', 'expired');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const calls = [];
    vi.stubGlobal('fetch', async (_url, init) => {
      calls.push(init.headers.Authorization);
      return init.headers.Authorization ? new Response('{}', { status: 401 }) : Response.json({ login: 'octocat' });
    });
    const { fetchUser } = await import('../app/utils/github');
    expect(await fetchUser('octocat')).toEqual({ login: 'octocat' });
    expect(calls).toEqual(['Bearer expired', undefined]);
    vi.unstubAllEnvs();
  });
});
