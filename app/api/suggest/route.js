import { NextResponse } from 'next/server';
import { getSession } from '../../utils/auth';
import { GitHubError, searchUsers } from '../../utils/github';
import { clientIp, rateLimit } from '../../utils/rateLimit';
import { cleanQuery } from '../../utils/suggest';

const TTL = 60 * 60 * 1000;
const MAX_ENTRIES = 500;
const cache = new Map();

const reply = (users, status = 200) => NextResponse.json({ users }, {
  status,
  headers: { 'Cache-Control': status === 200 ? 'public, max-age=300, s-maxage=3600' : 'no-store' },
});

// GET /api/suggest?q=octo. Suggestions are a convenience, so a failure returns an
// empty list with an error status and the search box carries on without them.
export async function GET(request) {
  const query = cleanQuery(request.nextUrl.searchParams.get('q')).toLowerCase();
  if (query.length < 2) return reply([]);
  const hit = cache.get(query);
  if (hit && hit.expiresAt > Date.now()) return reply(hit.users);
  if (!rateLimit(`suggest:${clientIp(request.headers)}`, 60).ok) return reply([], 429);

  try {
    const users = await searchUsers(query, (await getSession())?.token);
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value);
    cache.set(query, { users, expiresAt: Date.now() + TTL });
    return reply(users);
  } catch (err) {
    if (!(err instanceof GitHubError)) console.error('Suggest failed:', err);
    return reply([], err.code === 'rate_limited' ? 429 : 502);
  }
}
