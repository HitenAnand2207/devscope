// GitHub data access and the numbers derived from it.

const BASE = 'https://api.github.com';
const DAY = 24 * 60 * 60 * 1000;
const MAX_REPO_PAGES = 3;

export class GitHubError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'GitHubError';
    this.code = code; // not_found | private | rate_limited | unavailable
  }
}

let serverTokenRejected = false;

function serverToken() {
  return serverTokenRejected ? null : process.env.GITHUB_TOKEN || null;
}

async function request(path, { token, ...init } = {}) {
  const auth = token || serverToken();
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      cache: 'no-store', // analysis.js keeps its own cache
      signal: AbortSignal.timeout(10_000),
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'devscope',
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      },
    });
  } catch {
    throw new GitHubError('unavailable', 'GitHub did not respond');
  }

  // A visitor's sign-in was revoked at GitHub: carry on as if signed out.
  if (res.status === 401 && token) return request(path, init);

  // An expired GITHUB_TOKEN should not take the whole site down.
  if (res.status === 401 && auth) {
    if (!serverTokenRejected) console.warn('GITHUB_TOKEN was rejected by GitHub. Continuing without it; create a new one.');
    serverTokenRejected = true;
    return request(path, init);
  }
  return res;
}

async function getJson(path, token) {
  const res = await request(path, { token });
  if (res.ok) return res.json();
  if (res.status === 404) throw new GitHubError('not_found', 'User not found');
  if (res.status === 429 || (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0')) {
    throw new GitHubError('rate_limited', 'GitHub rate limit exceeded');
  }
  throw new GitHubError('unavailable', `GitHub responded with ${res.status}`);
}

export function fetchUser(username, token) {
  return getJson(`/users/${encodeURIComponent(username)}`, token);
}

// Public repositories, most recently pushed first, up to 300.
export async function fetchRepos(username, token) {
  const all = [];
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const repos = await getJson(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=pushed`,
      token
    );
    all.push(...repos);
    if (repos.length < 100) break;
  }
  return all;
}

// The contribution calendar is only in the GraphQL API, which always needs a
// token. Returns null when it is unavailable (no token, or an organization).
export async function fetchContributionDays(username, token) {
  if (!token && !serverToken()) return null;
  try {
    const res = await request('/graphql', {
      token,
      method: 'POST',
      body: JSON.stringify({
        query: `query($login: String!) { user(login: $login) { contributionsCollection {
          contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`,
        variables: { login: username },
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const weeks = json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
    if (!weeks) return null;
    return weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })));
  } catch {
    return null;
  }
}

// GitHub's API reports zeros for a private profile without saying why, and an
// idle public account looks the same. Only the public profile page tells them
// apart, so it is read when the numbers leave the question open.
export async function isPrivateProfile(user, contributionDays) {
  if (user.type !== 'User') return false;
  const quiet = contributionDays ? contributionDays.every((d) => d.count === 0) : !user.followers && !user.following;
  if (!quiet) return false;
  try {
    const res = await fetch(`https://github.com/${encodeURIComponent(user.login)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6_000),
      headers: { Accept: 'text/html', 'User-Agent': 'devscope' },
    });
    if (!res.ok) return false;
    const notice = new RegExp(`<h2[^>]*>\\s*@${user.login}(?:'|’|&#39;|&apos;)s activity is private\\s*</h2>`, 'i');
    return notice.test(await res.text());
  } catch {
    return false;
  }
}

// People matching what has been typed so far. GraphQL also gives display names
// but needs a token; the REST search works without one, at a lower limit.
export async function searchUsers(query, token, limit = 6) {
  if (token || serverToken()) {
    const res = await request('/graphql', {
      token,
      method: 'POST',
      body: JSON.stringify({
        query: `query($q: String!, $n: Int!) { search(type: USER, query: $q, first: $n) {
          nodes { ... on User { login name avatarUrl(size: 56) } } } }`,
        variables: { q: `${query} type:user`, n: limit },
      }),
    });
    const nodes = res.ok ? (await res.json()).data?.search?.nodes : null;
    if (nodes) return nodes.filter((n) => n?.login).map((n) => ({ login: n.login, name: n.name || null, avatar: n.avatarUrl }));
  }
  const found = await getJson(`/search/users?q=${encodeURIComponent(`${query} type:user`)}&per_page=${limit}`, token);
  return found.items.map((u) => ({ login: u.login, name: null, avatar: u.avatar_url }));
}

// Fallback for the calendar: how many repositories were last pushed on each day.
export function calcPushDays(repos, now = Date.now()) {
  const counts = {};
  for (const repo of repos) {
    if (!repo.pushed_at) continue;
    const key = new Date(repo.pushed_at).toISOString().slice(0, 10);
    counts[key] = (counts[key] || 0) + 1;
  }
  const today = new Date(new Date(now).toISOString().slice(0, 10)).getTime();
  const start = today - (52 * 7 + new Date(today).getUTCDay()) * DAY;
  const days = [];
  for (let t = start; t <= today; t += DAY) {
    const date = new Date(t).toISOString().slice(0, 10);
    days.push({ date, count: counts[date] || 0 });
  }
  return days;
}

// Splits days into Sunday-first weeks.
export function groupWeeks(days) {
  const weeks = [];
  for (const day of days) {
    if (!weeks.length || new Date(day.date).getUTCDay() === 0) weeks.push([]);
    weeks[weeks.length - 1].push(day);
  }
  return weeks;
}

export function calcActivityStats(days) {
  const weeks = groupWeeks(days);
  let run = 0;
  let longestStreak = 0;
  for (const { count } of days) {
    run = count > 0 ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  }
  // Today may still be empty without breaking a streak.
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let currentStreak = 0;
  while (i >= 0 && days[i].count > 0) {
    currentStreak++;
    i--;
  }
  return {
    total: days.reduce((sum, d) => sum + d.count, 0),
    weeks: weeks.length,
    activeWeeks: weeks.filter((w) => w.some((d) => d.count > 0)).length,
    currentStreak,
    longestStreak,
  };
}

export function calcMonths(days) {
  const months = new Map();
  for (const { date, count } of days) {
    const key = date.slice(0, 7);
    months.set(key, (months.get(key) || 0) + count);
  }
  return [...months].slice(-12).map(([key, total]) => ({ key, total }));
}

// Repositories per primary language, forks left out, most common first.
export function calcLanguages(repos) {
  const langs = {};
  for (const repo of repos) {
    if (repo.language && !repo.fork) langs[repo.language] = (langs[repo.language] || 0) + 1;
  }
  return Object.fromEntries(Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 8));
}

export function calcTotalStars(repos) {
  return repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
}

export function calcTotalForks(repos) {
  return repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);
}

export function calcVelocityStats(repos, now = Date.now()) {
  const pushedWithin = (days) =>
    repos.filter((r) => r.pushed_at && now - new Date(r.pushed_at).getTime() <= days * DAY).length;
  return {
    activeRepos30d: pushedWithin(30),
    activeRepos90d: pushedWithin(90),
    archivedRepos: repos.filter((r) => r.archived).length,
  };
}

// Activity score out of 100. Each part is returned so the page can show its working.
export function calcScore({ source = 'contributions', activeWeeks, weeks, activeRepos90d, stars, profileCompleteness }) {
  const part = (label, max, ratio, detail) => ({
    label, max, detail, points: Math.round(max * Math.min(1, Math.max(0, ratio || 0))),
  });
  const parts = [
    part('Consistency', 40, weeks ? activeWeeks / weeks : 0, `${source === 'pushes' ? 'Repositories last pushed' : 'Active'} in ${activeWeeks} of ${weeks} weeks`),
    part('Recent work', 30, activeRepos90d / 5, `${activeRepos90d} ${activeRepos90d === 1 ? 'repository' : 'repositories'} pushed in 90 days`),
    part('Reach', 20, Math.log10(stars + 1) / 4, `${stars.toLocaleString('en-US')} ${stars === 1 ? 'star' : 'stars'} earned`),
    part('Profile', 10, profileCompleteness / 100, `${profileCompleteness}% of profile fields filled in`),
  ];
  return { total: parts.reduce((sum, p) => sum + p.points, 0), parts };
}

export function normalizeRepositories(repos) {
  return repos
    .map((repo) => ({
      id: repo.id,
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0,
      issues: repo.open_issues_count || 0,
      pushed_at: repo.pushed_at,
      created_at: repo.created_at,
      html_url: repo.html_url,
      archived: Boolean(repo.archived),
      fork: Boolean(repo.fork),
    }))
    .sort((a, b) => b.stars - a.stars || b.forks - a.forks);
}

const PROFILE_FIELDS = { name: 'name', bio: 'bio', location: 'location', blog: 'website', company: 'company', twitter_username: 'X handle' };

export function missingProfileFields(user) {
  return Object.entries(PROFILE_FIELDS).filter(([key]) => !user[key]).map(([, label]) => label);
}

export function calcProfileCompleteness(user) {
  const all = Object.keys(PROFILE_FIELDS).length;
  return Math.round(((all - missingProfileFields(user).length) / all) * 100);
}
