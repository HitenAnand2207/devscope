import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as login } from '../app/api/auth/login/route';
import { GET as callback } from '../app/api/auth/callback/route';
import { unseal } from '../app/utils/session';

const get = (path, cookie) => new NextRequest(`http://localhost:3000${path}`, cookie ? { headers: { cookie } } : undefined);

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.stubEnv('GITHUB_CLIENT_ID', 'id');
  vi.stubEnv('GITHUB_CLIENT_SECRET', 'secret');
  vi.stubEnv('SESSION_SECRET', 's'.repeat(40));
});

async function start() {
  const res = await login(get('/api/auth/login?returnTo=/u/octocat'));
  return { url: new URL(res.headers.get('location')), cookie: `devscope-oauth=${res.cookies.get('devscope-oauth').value}` };
}

describe('sign-in', () => {
  it('sends state and PKCE and asks for no scope', async () => {
    const { url } = await start();
    expect(url.host).toBe('github.com');
    expect(url.searchParams.get('code_challenge')).toHaveLength(43);
    expect(url.searchParams.get('state')).toBeTruthy();
    expect(url.searchParams.has('scope')).toBe(false);
  });

  it('rejects a callback with a missing or wrong state without contacting GitHub', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { cookie } = await start();
    for (const req of [get('/api/auth/callback?code=c&state=wrong', cookie), get('/api/auth/callback?code=c&state=x')]) {
      const res = await callback(req);
      expect(res.headers.get('location')).toBe('http://localhost:3000/signin?error=expired');
      expect(res.cookies.get('devscope-session')).toBeUndefined();
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('creates an HttpOnly session and never puts the token in the response', async () => {
    vi.stubGlobal('fetch', async (url) =>
      String(url).includes('access_token') ? Response.json({ access_token: 'gho_secret' }) : Response.json({ login: 'octocat', avatar_url: 'a' })
    );
    const { url, cookie } = await start();
    const res = await callback(get(`/api/auth/callback?code=c&state=${url.searchParams.get('state')}`, cookie));
    expect(res.headers.get('location')).toBe('http://localhost:3000/u/octocat');
    const session = res.cookies.get('devscope-session');
    expect(session).toMatchObject({ httpOnly: true, sameSite: 'lax' });
    expect(unseal(session.value, 'session').login).toBe('octocat');
    expect(JSON.stringify([...res.headers]) + (await res.text())).not.toContain('gho_secret');
  });
});
