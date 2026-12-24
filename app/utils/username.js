// GitHub usernames: letters, digits and single hyphens, 39 characters at most.
// Every username passes through here before it is put in a URL or a query.
export function cleanUsername(input) {
  if (typeof input !== 'string') return null;
  const value = input.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/$/, '');
  return /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(value) ? value : null;
}
