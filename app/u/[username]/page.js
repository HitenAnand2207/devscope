import Problem from '../../components/Problem';
import Report from '../../components/Report';
import { loadAnalysis } from '../../utils/analysis';
import { authConfigured, getSession } from '../../utils/auth';

export async function generateMetadata({ params }) {
  const { username } = await params;
  const { data, error } = await loadAnalysis(username);
  if (!data) return { title: error === 'private' ? 'Private profile' : 'Report unavailable', robots: { index: false } };
  const { profile, stats } = data;
  return {
    title: `${profile.name || profile.login} on GitHub`,
    description: `${stats.repos.toLocaleString('en-US')} public repositories, ${stats.stars.toLocaleString('en-US')} stars and an activity score of ${stats.score}/100.`,
  };
}

export default async function ReportPage({ params }) {
  const { username } = await params;
  const { data, error } = await loadAnalysis(username);
  if (error) return <Problem code={error} username={username} canSignIn={authConfigured() && !(await getSession())} />;
  return <Report data={data} />;
}
