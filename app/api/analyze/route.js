import { NextResponse } from 'next/server';
import { generateInsight } from '../../utils/aiInsight';
import { getAnalysis } from '../../utils/analysis';
import { GitHubError } from '../../utils/github';
import { cleanUsername } from '../../utils/username';

const FAILURES = {
  not_found: [404, 'No GitHub account has that username.'],
  private: [403, 'This GitHub profile is private, so there are no results to show.'],
  rate_limited: [429, 'Too many requests. Try again in a few minutes.'],
  unavailable: [502, 'GitHub is not responding. Try again shortly.'],
};

// Public JSON API: GET /api/analyze?username=octocat, or POST { "username": "octocat" }.
async function respond(request, rawUsername) {
  const username = cleanUsername(rawUsername);
  if (!username) return NextResponse.json({ error: 'Enter a valid GitHub username.' }, { status: 400 });
  try {
    const data = await getAnalysis(username, { headers: request.headers });
    const insight = await generateInsight(data);
    return NextResponse.json(
      { ...data, insight: insight.text },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } }
    );
  } catch (err) {
    if (!(err instanceof GitHubError)) console.error('Analyze failed:', err);
    const [status, error] = FAILURES[err.code] || [500, 'Something went wrong on our side.'];
    return NextResponse.json({ error }, { status });
  }
}

export async function GET(request) {
  return respond(request, request.nextUrl.searchParams.get('username'));
}

export async function POST(request) {
  return respond(request, (await request.json().catch(() => null))?.username);
}
