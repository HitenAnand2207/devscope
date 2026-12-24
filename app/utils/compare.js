export function compareProfiles(a, b) {
  const contributions = a.activity.source === 'contributions' && b.activity.source === 'contributions';
  return [
    ['Activity score', a.stats.score, b.stats.score],
    ...(contributions ? [['Contributions this year', a.stats.total, b.stats.total], ['Longest streak in days', a.stats.longestStreak, b.stats.longestStreak]] : []),
    ['Repositories pushed in 90 days', a.stats.activeRepos90d, b.stats.activeRepos90d],
    ['Stars', a.stats.stars, b.stats.stars],
    ['Followers', a.profile.followers, b.profile.followers],
    ['Public repositories', a.stats.repos, b.stats.repos],
  ].map(([label, x, y]) => ({ label, a: x, b: y, leader: x === y ? null : x > y ? 'a' : 'b' }));
}
