import { describe, it, expect, vi, afterEach } from 'vitest';
import { isPrivateProfile } from '../app/utils/github';
import { cleanQuery, mergeSuggestions } from '../app/utils/suggest';

afterEach(() => vi.unstubAllGlobals());

describe('private profiles', () => {
  const user = { login: 'someone', type: 'User', followers: 0, following: 0 };
  const quiet = [{ date: '2026-12-24', count: 0 }];
  const page = (html, status = 200) => {
    const get = vi.fn(async () => new Response(html, { status }));
    vi.stubGlobal('fetch', get);
    return get;
  };
  const notice = '<h2 class="h4">@someone\'s activity is private</h2>';

  it('are recognised from the notice on the profile page', async () => {
    page(notice);
    expect(await isPrivateProfile(user, quiet)).toBe(true);
    expect(await isPrivateProfile(user, null)).toBe(true);
  });
  it('are not confused with idle accounts, other people or a failed request', async () => {
    page('<h2>0 contributions in the last year</h2>');
    expect(await isPrivateProfile(user, quiet)).toBe(false);
    page(notice.replace('someone', 'another'));
    expect(await isPrivateProfile(user, quiet)).toBe(false);
    page('', 500);
    expect(await isPrivateProfile(user, quiet)).toBe(false);
  });
  it('need no page request when there is visible activity, or for organizations', async () => {
    const get = page(notice);
    expect(await isPrivateProfile(user, [{ date: '2026-12-24', count: 3 }])).toBe(false);
    expect(await isPrivateProfile({ ...user, followers: 2 }, null)).toBe(false);
    expect(await isPrivateProfile({ ...user, type: 'Organization' }, null)).toBe(false);
    expect(get).not.toHaveBeenCalled();
  });
});

describe('search suggestions', () => {
  it('reduces input to plain words', () => {
    expect(cleanQuery('  https://github.com/octocat ')).toBe('octocat');
    expect(cleanQuery('@octo')).toBe('octo');
    expect(cleanQuery('org:github "x"')).toBe('org github x');
    expect(cleanQuery('José  Ñu')).toBe('José Ñu');
    expect(cleanQuery(null)).toBe('');
  });
  it('puts known users first, without repeats', () => {
    const found = [{ login: 'octocat', name: 'The Octocat' }, { login: 'octo-org', name: null }];
    const merged = mergeSuggestions('oct', ['Octocat', 'torvalds', 'Octocat'], found);
    expect(merged.map((u) => u.login)).toEqual(['Octocat', 'octo-org']);
    expect(merged[0]).toMatchObject({ known: true, name: 'The Octocat' });
  });
  it('offers recent users before anything is typed', () => {
    expect(mergeSuggestions('', ['a', 'b'], []).map((u) => u.login)).toEqual(['a', 'b']);
  });
});
