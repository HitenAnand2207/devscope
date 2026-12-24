import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

// Snapshots go to Upstash Redis when it is configured, otherwise to a local
// file. Serverless hosts have no lasting disk, so there the file is not used.
const TTL_SECONDS = 180 * 24 * 60 * 60;

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

function filePath() {
  return process.env.SNAPSHOT_FILE || path.join(/* turbopackIgnore: true */ process.cwd(), 'data', 'permalinks.json');
}

export function snapshotsEnabled() {
  return Boolean(redisConfig()) || !process.env.VERCEL;
}

async function redis(command) {
  const { url, token } = redisConfig();
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Snapshot store responded with ${res.status}`);
  return (await res.json()).result;
}

async function readFileStore() {
  try {
    return JSON.parse(await fs.readFile(filePath(), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    throw err;
  }
}

export async function saveSnapshot(payload) {
  const id = randomBytes(9).toString('base64url');
  const entry = { createdAt: new Date().toISOString(), payload };
  if (redisConfig()) {
    await redis(['SET', `snapshot:${id}`, JSON.stringify(entry), 'EX', TTL_SECONDS]);
  } else {
    const all = await readFileStore();
    all[id] = entry;
    await fs.mkdir(path.dirname(filePath()), { recursive: true });
    await fs.writeFile(filePath(), JSON.stringify(all));
  }
  return id;
}

export async function loadSnapshot(id) {
  if (!/^[\w-]{5,20}$/.test(id || '') || !snapshotsEnabled()) return null;
  if (redisConfig()) {
    const raw = await redis(['GET', `snapshot:${id}`]);
    return raw ? JSON.parse(raw) : null;
  }
  const all = await readFileStore();
  return Object.hasOwn(all, id) ? all[id] : null;
}
