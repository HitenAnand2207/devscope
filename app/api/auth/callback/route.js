import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { appOrigin, authConfigured, cookieOptions, FLOW_COOKIE, SESSION_COOKIE } from '../../../utils/auth';
import { safeReturnTo, seal, unseal } from '../../../utils/session';

const MAX_SESSION = 8 * 60 * 60;

function sameString(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function GET(request) {
  const origin = appOrigin(request);
  const finish = (path) => {
    const res = NextResponse.redirect(`${origin}${path}`);
    res.cookies.set(FLOW_COOKIE, '', { ...cookieOptions, maxAge: 0 });
    return res;
  };
  if (!authConfigured()) return finish('/signin');

  const params = request.nextUrl.searchParams;
  const flow = unseal(request.cookies.get(FLOW_COOKIE)?.value || '', 'oauth');
  if (!flow || !params.get('state') || !sameString(flow.state, params.get('state'))) return finish('/signin?error=expired');
  if (params.get('error') || !params.get('code')) return finish('/signin?error=denied');

  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: params.get('code'),
        redirect_uri: `${origin}/api/auth/callback`,
        code_verifier: flow.verifier,
      }),
    });
    const token = await tokenRes.json();
    if (!token.access_token) throw new Error(token.error || 'no token returned');

    const profileRes = await fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'devscope' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!profileRes.ok) throw new Error(`profile request returned ${profileRes.status}`);
    const user = await profileRes.json();

    const maxAge = Math.min(Number(token.expires_in) || MAX_SESSION, MAX_SESSION);
    const session = { login: user.login, avatar: user.avatar_url, token: token.access_token };
    const res = finish(safeReturnTo(flow.returnTo));
    res.cookies.set(SESSION_COOKIE, seal(session, maxAge, 'session'), { ...cookieOptions, maxAge });
    return res;
  } catch (err) {
    console.error('Sign-in failed:', err.message);
    return finish('/signin?error=failed');
  }
}
