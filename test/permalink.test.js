import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/permalink/route';
import { loadSnapshot, saveSnapshot, snapshotsEnabled } from '../app/utils/snapshots';

let dir;
beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'devscope-'));
  vi.stubEnv('SNAPSHOT_FILE', path.join(dir, 'snapshots.json')); // never the real store
  for (const name of ['VERCEL', 'UPSTASH_REDIS_REST_URL', 'KV_REST_API_URL']) vi.stubEnv(name, '');
});
afterAll(() => fs.rm(dir, { recursive: true, force: true }));

const post = (body) => POST(new NextRequest('http://localhost/api/permalink', { method: 'POST', body: JSON.stringify(body) }));

describe('snapshots', () => {
  it('saves and loads', async () => {
    const id = await saveSnapshot({ hello: 'world' });
    expect((await loadSnapshot(id)).payload).toEqual({ hello: 'world' });
    expect(await loadSnapshot('missing1')).toBeNull();
    expect(await loadSnapshot('../../etc')).toBeNull();
    expect(await loadSnapshot('constructor')).toBeNull();
  });
  it('ignores report data sent by the browser', async () => {
    expect((await post({ payload: { profile: { login: 'fake' } } })).status).toBe(400);
  });
  it('is off on Vercel until a store is configured', async () => {
    vi.stubEnv('VERCEL', '1');
    expect(snapshotsEnabled()).toBe(false);
    expect((await post({ username: 'octocat' })).status).toBe(503);
    vi.stubEnv('VERCEL', '');
  });
});
