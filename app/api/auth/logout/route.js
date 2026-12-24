import { NextResponse } from 'next/server';
import { appOrigin, cookieOptions, getSession, SESSION_COOKIE } from '../../../utils/auth';

export async function POST(request) {
  const origin = appOrigin(request);
  if (request.headers.get('origin') !== origin) return NextResponse.json({ error: 'Cross-site request' }, { status: 403 });

  const session = await getSession();
  if (session) {
    // Best effort: also cancel the token at GitHub, not just the cookie here.
    const id = process.env.GITHUB_CLIENT_ID;
    await fetch(`https://api.github.com/applications/${id}/token`, {
      method: 'DELETE',
      headers: {
        Authorization: `Basic ${Buffer.from(`${id}:${process.env.GITHUB_CLIENT_SECRET}`).toString('base64')}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'devscope',
      },
      body: JSON.stringify({ access_token: session.token }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => {});
  }
  const res = NextResponse.redirect(`${origin}/`, 303);
  res.cookies.set(SESSION_COOKIE, '', { ...cookieOptions, maxAge: 0 });
  return res;
}
