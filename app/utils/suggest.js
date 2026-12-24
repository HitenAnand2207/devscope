// What people type while searching, reduced to plain words: search qualifiers
// such as "org:" would otherwise change the meaning of the query.
export function cleanQuery(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/^\s*(https?:\/\/)?(www\.)?github\.com\//i, '')
    .replace(/[^\p{L}\p{M}\p{N}\-. ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

// The visitor's own saved and recent users first, then people found on GitHub.
export function mergeSuggestions(query, known, found, limit = 7) {
  const q = query.toLowerCase();
  const own = [...new Set(known)].filter((login) => login.toLowerCase().startsWith(q)).slice(0, q ? 3 : limit);
  const seen = new Set(own.map((login) => login.toLowerCase()));
  return [
    ...own.map((login) => ({
      login, name: found.find((u) => u.login.toLowerCase() === login.toLowerCase())?.name || null,
      avatar: `https://github.com/${login}.png?size=56`, known: true,
    })),
    ...found.filter((u) => !seen.has(u.login.toLowerCase())),
  ].slice(0, limit);
}
