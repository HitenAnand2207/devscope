import { ImageResponse } from 'next/og';
import { loadAnalysis } from '../../utils/analysis';

export const alt = 'DevScope report';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }) {
  const { username } = await params;
  const { data, error } = await loadAnalysis(username);
  const facts = data
    ? [[data.stats.stars, 'stars'], [data.stats.repos, 'repositories'], [data.stats.score, 'activity score']]
    : [];
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#131D4A', color: '#EAEEFC', padding: 72 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
          {data && <img src={data.profile.avatar_url} alt="" width={180} height={180} style={{ borderRadius: 90 }} />}
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 820 }}>
            <div style={{ fontSize: 72, lineHeight: 1.1 }}>{(data?.profile.name || username).slice(0, 40)}</div>
            <div style={{ fontSize: 36, color: '#FFCB52', marginTop: 12 }}>{`@${data?.profile.login || username}`}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 72 }}>
          {facts.map(([value, label]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: 76, color: '#FFCB52' }}>{value.toLocaleString('en-US')}</div>
              <div style={{ fontSize: 30, color: '#A9B4DC' }}>{label}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 30 }}>{error === 'private' ? 'This GitHub profile is private' : 'DevScope'}</div>
      </div>
    ),
    size
  );
}
