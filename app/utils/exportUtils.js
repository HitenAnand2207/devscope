// Sharing links and file exports.

const origin = () => (typeof window !== 'undefined' ? window.location.origin : '');
const n = (v) => Number(v || 0).toLocaleString('en-US');

export function generateShareableLink(username, baseUrl = origin()) {
  return `${baseUrl}/u/${encodeURIComponent(username)}`;
}

export function generateComparisonLink(a, b, baseUrl = origin()) {
  return `${baseUrl}/compare/${encodeURIComponent(a)}/${encodeURIComponent(b)}`;
}

export function generateTwitterShareUrl(username, stats) {
  const text = `@${username} on GitHub: ${n(stats.repos)} repositories, ${n(stats.stars)} stars and an activity score of ${stats.score}/100.`;
  return `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url: generateShareableLink(username) })}`;
}

export function generateLinkedInShareUrl(username) {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(generateShareableLink(username))}`;
}

export function generateBadge(username, score, baseUrl = origin()) {
  return `[![DevScope activity score](https://img.shields.io/badge/DevScope-${score}%2F100-2F45D8)](${generateShareableLink(username, baseUrl)})`;
}

// Quotes every cell, and stops spreadsheets from running text as a formula.
export function csvCell(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function reposToCSV(repos) {
  const rows = repos.map((r) => [r.name, r.language || '', r.stars, r.forks, r.issues, r.archived ? 'yes' : 'no', r.fork ? 'yes' : 'no', r.pushed_at || '', r.html_url, r.description || '']);
  return [['Name', 'Language', 'Stars', 'Forks', 'Open issues', 'Archived', 'Fork', 'Last push', 'URL', 'Description'], ...rows]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n');
}

export function generateMarkdownSummary(data) {
  if (!data) return '';
  const { profile = {}, stats = {}, topLanguages = {} } = data;
  const languages = Object.entries(topLanguages).map(([lang, count]) => `- ${lang}: ${count}`).join('\n');
  return `# DevScope report for @${profile.login}

${[profile.name && `**${profile.name}**`, profile.bio].filter(Boolean).join('\n\n')}

## Overview
- Repositories: ${n(stats.repos)}
- Stars: ${n(stats.stars)}
- Forks: ${n(stats.forks)}
- Followers: ${n(profile.followers)}
- Activity score: ${stats.score || 0}/100

## Languages, by repository
${languages || 'None detected'}
`;
}

const escapeHTML = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function generateHTMLReport(data) {
  if (!data) return '';
  const { profile = {}, stats = {}, topLanguages = {} } = data;
  const row = ([k, v]) => `<tr><th scope="row">${escapeHTML(k)}</th><td>${escapeHTML(v)}</td></tr>`;
  const overview = [['Repositories', n(stats.repos)], ['Stars', n(stats.stars)], ['Forks', n(stats.forks)], ['Followers', n(profile.followers)], ['Activity score', `${stats.score || 0}/100`]];
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DevScope report for @${escapeHTML(profile.login)}</title>
<style>body{font:16px/1.6 system-ui,sans-serif;color:#131d4a;background:#fff;max-width:640px;margin:48px auto;padding:0 20px}
h1{line-height:1.15;margin:0}table{width:100%;border-collapse:collapse}th,td{padding:10px 0;border-bottom:1px solid #d3daec;text-align:left;font-weight:400}td{text-align:right;font-weight:700}</style></head>
<body><h1>${escapeHTML(profile.name || profile.login)}</h1><p>@${escapeHTML(profile.login)}</p><p>${escapeHTML(profile.bio)}</p>
<h2>Overview</h2><table>${overview.map(row).join('')}</table>
<h2>Languages, by repository</h2><table>${Object.entries(topLanguages).map(row).join('')}</table></body></html>`;
}

export function download(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
