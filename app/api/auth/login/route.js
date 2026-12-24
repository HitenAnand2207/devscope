import { createHash, randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { appOrigin, authConfigured, cookieOptions, FLOW_COOKIE } from '../../../utils/auth';
import { safeReturnTo, seal } from '../../../utils/session';

export async function GET(request) {
  const origin = appOrigin(request);
  if (!authConfigured()) return NextResponse.redirect(`${origin}/signin`);

  const state = randomBytes(24).toString('base64url');
  const verifier = randomBytes(32).toString('base64url');
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get('returnTo'));

  // No scope is requested: DevScope only ever reads public information.
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: `${origin}/api/auth/callback`,
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set(FLOW_COOKIE, seal({ state, verifier, returnTo }, 600, 'oauth'), { ...cookieOptions, maxAge: 600 });
  return res;
}
