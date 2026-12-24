import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

// Sessions live in an encrypted, tamper-proof cookie (AES-256-GCM), so sign-in
// needs no database and the GitHub token is never readable in the browser.

function key() {
  const secret = process.env.SESSION_SECRET || '';
  if (secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return createHash('sha256').update(secret).digest();
}

export function seal(data, maxAgeSeconds, purpose) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(purpose));
  const body = JSON.stringify({ data, exp: Date.now() + maxAgeSeconds * 1000 });
  const encrypted = Buffer.concat([cipher.update(body, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

export function unseal(value, purpose) {
  try {
    const raw = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12), { authTagLength: 16 });
    decipher.setAAD(Buffer.from(purpose));
    decipher.setAuthTag(raw.subarray(12, 28));
    const body = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
    const { data, exp } = JSON.parse(body);
    return exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

// Only same-site paths, so sign-in can't be used to bounce people elsewhere.
export function safeReturnTo(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/';
  try {
    const url = new URL(value, 'http://local.invalid');
    if (url.origin !== 'http://local.invalid' || url.pathname.startsWith('//')) return '/';
    return url.pathname + url.search;
  } catch {
    return '/';
  }
}
