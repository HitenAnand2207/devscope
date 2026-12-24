import { describe, expect, it } from 'vitest';
import { csvCell, generateComparisonLink, generateHTMLReport, generateMarkdownSummary, generateShareableLink } from '../app/utils/exportUtils';

describe('exports', () => {
  it('builds report and comparison links', () => {
    expect(generateShareableLink('octocat', 'https://example.com')).toBe('https://example.com/u/octocat');
    expect(generateComparisonLink('octocat', 'hubot', 'https://example.com')).toBe('https://example.com/compare/octocat/hubot');
  });
  it('includes languages in the Markdown summary', () => {
    const md = generateMarkdownSummary({ profile: { login: 'octocat' }, stats: { score: 74 }, topLanguages: { JavaScript: 2 } });
    expect(md).toContain('@octocat');
    expect(md).toContain('- JavaScript: 2');
  });
  it('escapes profile text in the HTML report', () => {
    const html = generateHTMLReport({ profile: { login: 'x', bio: '<img src=x onerror=alert(1)>' }, stats: {} });
    expect(html).not.toContain('<img');
  });
  it('neutralizes spreadsheet formulas', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell(-5)).toBe('"-5"');
  });
});
