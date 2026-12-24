import { beforeEach, describe, expect, it, vi } from 'vitest';
import { safeReturnTo, seal, unseal } from '../app/utils/session';

beforeEach(() => vi.stubEnv('SESSION_SECRET', 'a'.repeat(40)));

describe('sealed cookies', () => {
  it('round-trips without exposing the token', () => {
    const sealed = seal({ token: 'gho_secret' }, 60, 'session');
    expect(Buffer.from(sealed, 'base64url').toString('latin1')).not.toContain('gho_secret');
    expect(unseal(sealed, 'session')).toEqual({ token: 'gho_secret' });
  });
  it('rejects tampering, expiry, another purpose, another secret and junk', () => {
    const sealed = seal({ a: 1 }, 60, 'session');
    const bytes = Buffer.from(sealed, 'base64url');
    bytes[bytes.length - 1] ^= 1;
    expect(unseal(bytes.toString('base64url'), 'session')).toBeNull();
    expect(unseal(seal({ a: 1 }, -1, 'session'), 'session')).toBeNull();
    expect(unseal(sealed, 'oauth')).toBeNull();
    expect(unseal('junk', 'session')).toBeNull();
    vi.stubEnv('SESSION_SECRET', 'b'.repeat(40));
    expect(unseal(sealed, 'session')).toBeNull();
  });
  it('refuses a short secret', () => {
    vi.stubEnv('SESSION_SECRET', 'short');
    expect(() => seal({}, 60, 'session')).toThrow();
  });
});

it('only returns to paths on this site', () => {
  expect(safeReturnTo('/u/octocat?x=1')).toBe('/u/octocat?x=1');
  for (const bad of ['https://evil.test', '//evil.test', '/\\evil.test', '/..//evil.test', undefined]) expect(safeReturnTo(bad)).toBe('/');
});
