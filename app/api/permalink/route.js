import { NextResponse } from 'next/server';
import { getAnalysis } from '../../utils/analysis';
import { GitHubError } from '../../utils/github';
import { clientIp, rateLimit } from '../../utils/rateLimit';
import { loadSnapshot, saveSnapshot, snapshotsEnabled } from '../../utils/snapshots';
import { cleanUsername } from '../../utils/username';

// The server builds the snapshot itself from a username. Accepting report data
// from the browser would let anyone publish made-up reports under this domain.
export async function POST(request) {
  if (!snapshotsEnabled()) return NextResponse.json({ error: 'Snapshots are not set up on this site.' }, { status: 503 });

  const username = cleanUsername((await request.json().catch(() => null))?.username);
  if (!username) return NextResponse.json({ error: 'Enter a valid GitHub username.' }, { status: 400 });
  if (!rateLimit(`snapshot:${clientIp(request.headers)}`, 10, 60 * 60 * 1000).ok) {
    return NextResponse.json({ error: 'You can create 10 snapshots an hour. Try again later.' }, { status: 429 });
  }

  try {
    const data = await getAnalysis(username, { headers: request.headers }); // no session: public view only
    const id = await saveSnapshot({ ...data, repositories: data.repositories.slice(0, 30) });
    return NextResponse.json({ id, path: `/s/${id}` }, { status: 201 });
  } catch (err) {
    if (err.code === 'private') return NextResponse.json({ error: 'This GitHub profile is private.' }, { status: 403 });
    if (!(err instanceof GitHubError)) console.error('Snapshot failed:', err);
    return NextResponse.json({ error: 'The snapshot could not be created. Try again in a few minutes.' }, { status: 502 });
  }
}

export async function GET(request) {
  const entry = await loadSnapshot(request.nextUrl.searchParams.get('id'));
  return entry ? NextResponse.json(entry) : NextResponse.json({ error: 'Snapshot not found.' }, { status: 404 });
}
