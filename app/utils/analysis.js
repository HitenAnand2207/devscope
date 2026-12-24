import { cache } from 'react';
import {
  GitHubError, fetchUser, fetchRepos, fetchContributionDays, isPrivateProfile, calcPushDays, calcActivityStats, calcLanguages,
  calcTotalStars, calcTotalForks, calcVelocityStats, calcScore, normalizeRepositories, calcProfileCompleteness,
  missingProfileFields,
} from './github';
import { cleanUsername } from './username';
import { clientIp, rateLimit } from './rateLimit';

const TTL = 10 * 60 * 1000;
const PRIVATE_TTL = 60 * 1000; // short, so a profile made public shows up soon
const MAX_ENTRIES = 200;
const store = new Map();

export function buildAnalysis(user, repos, contributionDays) {
  const days = contributionDays || calcPushDays(repos);
  const activityStats = calcActivityStats(days);
  const velocity = calcVelocityStats(repos);
  const stars = calcTotalStars(repos);
  const profileCompleteness = calcProfileCompleteness(user);
  const score = calcScore({ source: contributionDays ? 'contributions' : 'pushes', ...activityStats, ...velocity, stars, profileCompleteness });

  return {
    profile: {
      login: user.login,
      name: user.name,
      type: user.type,
      bio: user.bio,
      avatar_url: user.avatar_url,
      html_url: user.html_url,
      followers: user.followers || 0,
      following: user.following || 0,
      location: user.location,
      company: user.company,
      blog: user.blog,
      public_repos: user.public_repos || 0,
      created_at: user.created_at,
      missing: missingProfileFields(user),
    },
    stats: {
      repos: user.public_repos ?? repos.length,
      reposAnalyzed: repos.length,
      stars,
      forks: calcTotalForks(repos),
      score: score.total,
      scoreParts: score.parts,
      profileCompleteness,
      ...velocity,
      ...activityStats,
    },
    activity: { source: contributionDays ? 'contributions' : 'pushes', days },
    topLanguages: calcLanguages(repos),
    repositories: normalizeRepositories(repos),
    analyzedAt: new Date().toISOString(),
  };
}

const privateProfile = () => new GitHubError('private', 'This GitHub profile is private');

// Signed-in visitors spend their own GitHub quota. What someone sees of their
// own profile can include private counts, so it is cached apart from the public copy.
export async function getAnalysis(rawUsername, { headers, session } = {}) {
  const username = cleanUsername(rawUsername);
  if (!username) throw new GitHubError('not_found', 'Not a valid GitHub username');

  const lower = username.toLowerCase();
  const isSelf = session?.login?.toLowerCase() === lower;
  const key = isSelf ? `self:${lower}` : lower;
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    if (hit.isPrivate) throw privateProfile();
    return hit.value;
  }

  if (headers && !rateLimit(`analyze:${clientIp(headers)}`, 30).ok) {
    throw new GitHubError('rate_limited', 'Too many requests');
  }

  const token = session?.token;
  const [user, repos, days] = await Promise.all([
    fetchUser(username, token), fetchRepos(username, token), fetchContributionDays(username, token),
  ]);
  const isPrivate = await isPrivateProfile(user, days);
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value);
  if (isPrivate) {
    store.set(key, { isPrivate, expiresAt: Date.now() + PRIVATE_TTL });
    throw privateProfile();
  }
  const value = buildAnalysis(user, repos, days);
  store.set(key, { value, expiresAt: Date.now() + TTL });
  return value;
}

// Metadata and page body share one lookup per request.
export const loadAnalysis = cache(async (username) => {
  const [{ headers }, { getSession }] = await Promise.all([import('next/headers'), import('./auth')]);
  try {
    return { data: await getAnalysis(username, { headers: await headers(), session: await getSession() }) };
  } catch (err) {
    if (err instanceof GitHubError) return { error: err.code };
    throw err;
  }
});
