import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildSuggestions, generateInsight } from '../app/utils/aiInsight';

const data = {
  profile: { login: 'octocat', missing: ['bio'], followers: 3 },
  stats: { repos: 5, stars: 1, activeWeeks: 10, weeks: 53, longestStreak: 4, activeRepos90d: 1, total: 40 },
  topLanguages: { JavaScript: 3, Python: 2 },
  activity: { source: 'contributions' },
  repositories: [{ name: 'a', stars: 1, pushed_at: new Date().toISOString() }],
};

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe('summary', () => {
  it('is composed from the numbers when there is no key', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    const { text, source } = await generateInsight(data);
    expect(source).toBe('numbers');
    expect(text).toContain('JavaScript and Python');
    expect(text).toContain('1 star.');
  });
  it('falls back when the model call fails', async () => {
    vi.stubEnv('GROQ_API_KEY', 'k');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }));
    expect((await generateInsight(data)).source).toBe('numbers');
  });
});

it('suggests specific fixes', () => {
  const titles = buildSuggestions(data).map((s) => s.title);
  expect(titles).toEqual(['Finish the profile', 'Describe the projects', 'Pick up recent work']);
});
